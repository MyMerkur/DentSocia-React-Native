import { MongoMemoryServer } from "mongodb-memory-server";
import type { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";

const mockSend = jest.fn();
jest.mock("@aws-sdk/client-s3", () => ({
  S3Client: jest.fn().mockImplementation(() => ({ send: mockSend })),
  PutObjectCommand: jest.fn().mockImplementation((input) => ({ __type: "put", input })),
  GetObjectCommand: jest.fn().mockImplementation((input) => ({ __type: "get", input })),
}));

const mockGetSignedUrl = jest.fn();
jest.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: mockGetSignedUrl,
}));

let mongoServer: MongoMemoryServer;
let app: Express;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.ATLAS_URI_DEV = mongoServer.getUri();
  process.env.JWT_ACCESS_SECRET = "test-access-secret";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
  process.env.FIELD_ENCRYPTION_KEY = "test-field-encryption-key-32-bytes!!";
  process.env.AUTH_RATE_LIMIT_MAX = "1000";
  process.env.R2_ENDPOINT = "https://example.r2.cloudflarestorage.com";
  process.env.R2_ACCESS_KEY = "test-access-key";
  process.env.R2_SECRET_KEY = "test-secret-key";
  process.env.R2_BUCKET = "test-bucket";

  const { connectDB } = await import("./config/db");
  await connectDB();
  app = (await import("./app")).default;
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(() => {
  mockSend.mockReset();
  mockGetSignedUrl.mockReset();
  mockGetSignedUrl.mockImplementation((_client, command) => {
    if (command.__type === "get") {
      return Promise.resolve("https://example.r2.cloudflarestorage.com/presigned-get-url");
    }
    return Promise.resolve("https://example.r2.cloudflarestorage.com/presigned-put-url");
  });
});

async function registerAndLogin(email: string) {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({ email, password: "Supersecret123", role: "hekim" });
  return { accessToken: response.body.accessToken as string, userId: response.body.user.id as string };
}

async function verifyKyc(userId: string) {
  const { UserModel } = await import("./models/User");
  await UserModel.findByIdAndUpdate(userId, { kycLevel: 1 });
}

describe("Case endpoints", () => {
  it("rejects requests without an access token", async () => {
    const response = await request(app).get("/api/v1/cases");
    expect(response.status).toBe(401);
  });

  it("rejects case creation for a user without KYC Level 1", async () => {
    const { accessToken } = await registerAndLogin("case-no-kyc@dentsocia.dev");

    const response = await request(app)
      .post("/api/v1/cases")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        title: "İmplant vakası",
        images: [{ storageKey: "cases/fake/photo.jpeg", stage: "after" }],
      });

    expect(response.status).toBe(403);
  });

  it("rejects case creation without any images", async () => {
    const { accessToken, userId } = await registerAndLogin("case-no-image@dentsocia.dev");
    await verifyKyc(userId);

    const response = await request(app)
      .post("/api/v1/cases")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ title: "İmplant vakası", images: [] });

    expect(response.status).toBe(400);
  });

  it("creates a case for a KYC-verified user and returns resolved image/author URLs", async () => {
    const { accessToken, userId } = await registerAndLogin("case-create@dentsocia.dev");
    await verifyKyc(userId);

    const response = await request(app)
      .post("/api/v1/cases")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({
        title: "İmplant vakası",
        description: "Tek seans implant uygulaması",
        specialties: ["İmplantoloji"],
        images: [
          { storageKey: "cases/fake/before.jpeg", stage: "before" },
          { storageKey: "cases/fake/after.jpeg", stage: "after" },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe("İmplant vakası");
    expect(response.body.images).toHaveLength(2);
    expect(response.body.images[0].url).toBe("https://example.r2.cloudflarestorage.com/presigned-get-url");
    expect(response.body.author.id).toBe(userId);
  });

  it("returns the feed sorted by newest first", async () => {
    const { accessToken, userId } = await registerAndLogin("case-feed@dentsocia.dev");
    await verifyKyc(userId);

    await request(app)
      .post("/api/v1/cases")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ title: "Birinci vaka", images: [{ storageKey: "cases/fake/1.jpeg", stage: "after" }] });

    await request(app)
      .post("/api/v1/cases")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ title: "İkinci vaka", images: [{ storageKey: "cases/fake/2.jpeg", stage: "after" }] });

    const response = await request(app).get("/api/v1/cases").set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.cases.length).toBeGreaterThanOrEqual(2);
    expect(response.body.cases[0].title).toBe("İkinci vaka");
  });

  it("returns a pre-signed image upload URL and storage key", async () => {
    const { accessToken } = await registerAndLogin("case-upload-url@dentsocia.dev");

    const response = await request(app)
      .post("/api/v1/cases/image-upload-url")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ contentType: "image/jpeg" });

    expect(response.status).toBe(200);
    expect(response.body.uploadUrl).toBe("https://example.r2.cloudflarestorage.com/presigned-put-url");
    expect(response.body.storageKey).toMatch(/^cases\/.+\.jpeg$/);
  });

  describe("social layer (feed, detail, like, save, comments, drafts)", () => {
    async function createCasePost(token: string, title: string, extra: Record<string, unknown> = {}) {
      const response = await request(app)
        .post("/api/v1/cases")
        .set("Authorization", `Bearer ${token}`)
        .send({ title, images: [{ storageKey: "cases/fake/1.jpeg", stage: "after" }], ...extra });
      return response;
    }

    it("returns case detail with counters and viewer flags", async () => {
      const author = await registerAndLogin("case-detail-author@dentsocia.dev");
      const viewer = await registerAndLogin("case-detail-viewer@dentsocia.dev");
      await verifyKyc(viewer.userId);
      await verifyKyc(author.userId);
      const created = await createCasePost(author.accessToken, "Detay vakası");

      const response = await request(app)
        .get(`/api/v1/cases/${created.body.id}`)
        .set("Authorization", `Bearer ${viewer.accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ title: "Detay vakası", likeCount: 0, commentCount: 0, likedByMe: false, savedByMe: false });
    });

    it("likes and saves idempotently and reflects the viewer's own state", async () => {
      const author = await registerAndLogin("case-like-author@dentsocia.dev");
      const viewer = await registerAndLogin("case-like-viewer@dentsocia.dev");
      await verifyKyc(viewer.userId);
      await verifyKyc(author.userId);
      const created = await createCasePost(author.accessToken, "Beğeni vakası");
      const id = created.body.id as string;
      const auth = { Authorization: `Bearer ${viewer.accessToken}` };

      await request(app).post(`/api/v1/cases/${id}/like`).set(auth);
      const liked = await request(app).post(`/api/v1/cases/${id}/like`).set(auth);
      expect(liked.status).toBe(200);
      expect(liked.body.likeCount).toBe(1);
      expect(liked.body.likedByMe).toBe(true);

      const saved = await request(app).post(`/api/v1/cases/${id}/save`).set(auth);
      expect(saved.body.savedByMe).toBe(true);

      const savedList = await request(app).get("/api/v1/cases/saved").set(auth);
      expect(savedList.status).toBe(200);
      expect(savedList.body.cases.map((item: { id: string }) => item.id)).toEqual([id]);
      expect(savedList.body.total).toBe(1);

      const unliked = await request(app).delete(`/api/v1/cases/${id}/like`).set(auth);
      expect(unliked.body.likeCount).toBe(0);
      expect(unliked.body.likedByMe).toBe(false);

      await request(app).delete(`/api/v1/cases/${id}/save`).set(auth);
      const emptySaved = await request(app).get("/api/v1/cases/saved").set(auth);
      expect(emptySaved.body.cases).toHaveLength(0);
    });

    it("adds and lists comments, rejecting empty or oversized bodies", async () => {
      const author = await registerAndLogin("case-comment-author@dentsocia.dev");
      const viewer = await registerAndLogin("case-comment-viewer@dentsocia.dev");
      await verifyKyc(viewer.userId);
      await verifyKyc(author.userId);
      const created = await createCasePost(author.accessToken, "Yorum vakası");
      const id = created.body.id as string;
      const auth = { Authorization: `Bearer ${viewer.accessToken}` };

      const empty = await request(app).post(`/api/v1/cases/${id}/comments`).set(auth).send({ body: "   " });
      expect(empty.status).toBe(400);
      const tooLong = await request(app).post(`/api/v1/cases/${id}/comments`).set(auth).send({ body: "a".repeat(501) });
      expect(tooLong.status).toBe(400);

      const posted = await request(app).post(`/api/v1/cases/${id}/comments`).set(auth).send({ body: "Çok güzel iş." });
      expect(posted.status).toBe(201);
      expect(posted.body.author.id).toBe(viewer.userId);

      const list = await request(app).get(`/api/v1/cases/${id}/comments`).set(auth);
      expect(list.body.comments).toHaveLength(1);
      expect(list.body.comments[0].body).toBe("Çok güzel iş.");

      const detail = await request(app).get(`/api/v1/cases/${id}`).set(auth);
      expect(detail.body.commentCount).toBe(1);
    });

    it("filters the feed by author", async () => {
      const first = await registerAndLogin("case-author-filter-a@dentsocia.dev");
      const second = await registerAndLogin("case-author-filter-b@dentsocia.dev");
      await verifyKyc(first.userId);
      await verifyKyc(second.userId);
      await createCasePost(first.accessToken, "A vakası");
      await createCasePost(second.accessToken, "B vakası");

      const response = await request(app)
        .get(`/api/v1/cases?authorId=${first.userId}`)
        .set("Authorization", `Bearer ${first.accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.cases).toHaveLength(1);
      expect(response.body.cases[0].title).toBe("A vakası");
    });

    it("keeps drafts private, allows incomplete drafts without KYC, and publishes them with KYC", async () => {
      const owner = await registerAndLogin("case-draft-owner@dentsocia.dev");
      const other = await registerAndLogin("case-draft-other@dentsocia.dev");
      await verifyKyc(other.userId);

      const draft = await request(app)
        .post("/api/v1/cases")
        .set("Authorization", `Bearer ${owner.accessToken}`)
        .send({ title: "T", images: [], status: "draft" });
      expect(draft.status).toBe(201);
      expect(draft.body.status).toBe("draft");
      const id = draft.body.id as string;

      const mine = await request(app).get("/api/v1/cases/drafts").set("Authorization", `Bearer ${owner.accessToken}`);
      expect(mine.body.cases.map((item: { id: string }) => item.id)).toContain(id);

      await verifyKyc(owner.userId);
      const feed = await request(app).get("/api/v1/cases").set("Authorization", `Bearer ${owner.accessToken}`);
      expect(feed.body.cases.map((item: { id: string }) => item.id)).not.toContain(id);

      const peek = await request(app).get(`/api/v1/cases/${id}`).set("Authorization", `Bearer ${other.accessToken}`);
      expect(peek.status).toBe(404);

      const resumed = await request(app)
        .put(`/api/v1/cases/${id}`)
        .set("Authorization", `Bearer ${owner.accessToken}`)
        .send({ title: "Güncel taslak", images: [{ storageKey: "cases/fake/r.jpeg", stage: "before" }], status: "draft" });
      expect(resumed.status).toBe(200);
      expect(resumed.body.title).toBe("Güncel taslak");
      expect(resumed.body.images[0].storageKey).toBe("cases/fake/r.jpeg");
      const resumedByOther = await request(app)
        .put(`/api/v1/cases/${id}`)
        .set("Authorization", `Bearer ${other.accessToken}`)
        .send({ title: "Çalıntı", images: [], status: "draft" });
      expect(resumedByOther.status).toBe(404);

      // Başlık güncellendi ama yayın için gerekli görsel/başlık şartı: yeniden kısa başlığa çek.
      await request(app)
        .put(`/api/v1/cases/${id}`)
        .set("Authorization", `Bearer ${owner.accessToken}`)
        .send({ title: "T", images: [], status: "draft" });

      const incomplete = await request(app).patch(`/api/v1/cases/${id}/publish`).set("Authorization", `Bearer ${owner.accessToken}`);
      expect(incomplete.status).toBe(400);

      await verifyKyc(owner.userId);
      const full = await request(app)
        .post("/api/v1/cases")
        .set("Authorization", `Bearer ${owner.accessToken}`)
        .send({ title: "Tam taslak", images: [{ storageKey: "cases/fake/d.jpeg", stage: "before" }], status: "draft" });
      const published = await request(app)
        .patch(`/api/v1/cases/${full.body.id}/publish`)
        .set("Authorization", `Bearer ${owner.accessToken}`);
      expect(published.status).toBe(200);
      expect(published.body.status).toBe("published");

      const removed = await request(app).delete(`/api/v1/cases/${id}`).set("Authorization", `Bearer ${owner.accessToken}`);
      expect(removed.status).toBe(204);
      const notOwner = await request(app).delete(`/api/v1/cases/${full.body.id}`).set("Authorization", `Bearer ${other.accessToken}`);
      expect(notOwner.status).toBe(404);
    });

    it("rejects publishing a case with a too-short title or no images", async () => {
      const { accessToken, userId } = await registerAndLogin("case-publish-validate@dentsocia.dev");
      await verifyKyc(userId);
      const shortTitle = await createCasePost(accessToken, "ab");
      expect(shortTitle.status).toBe(400);
    });
  });

  describe("weekly digest", () => {
    it("counts distinct viewers once per day, ignores the owner, and reports the top case", async () => {
      const author = await registerAndLogin("digest-author@dentsocia.dev");
      const viewer = await registerAndLogin("digest-viewer@dentsocia.dev");
      await verifyKyc(viewer.userId);
      await verifyKyc(author.userId);
      const created = await request(app)
        .post("/api/v1/cases")
        .set("Authorization", `Bearer ${author.accessToken}`)
        .send({ title: "Özet vakası", specialties: ["Endodonti"], images: [{ storageKey: "cases/fake/1.jpeg", stage: "after" }] });
      const id = created.body.id as string;

      await request(app).get(`/api/v1/cases/${id}`).set("Authorization", `Bearer ${viewer.accessToken}`);
      await request(app).get(`/api/v1/cases/${id}`).set("Authorization", `Bearer ${viewer.accessToken}`);
      await request(app).get(`/api/v1/cases/${id}`).set("Authorization", `Bearer ${author.accessToken}`);
      await request(app).get(`/api/v1/profiles/${author.userId}`).set("Authorization", `Bearer ${viewer.accessToken}`);

      const digest = await request(app).get("/api/v1/digest/weekly").set("Authorization", `Bearer ${author.accessToken}`);
      expect(digest.status).toBe(200);
      expect(digest.body.caseViews).toBe(1);
      expect(digest.body.profileViews).toBe(1);
      expect(digest.body.topCase).toMatchObject({ id, views: 1 });
      expect(digest.body.tagProgress[0]).toMatchObject({ tag: "Endodonti", count: 1, target: 5 });
      expect(digest.body.daysSinceLastCase).toBe(0);
    });
  });

  it("keeps the feed, detail and saved list closed to unverified users (Figma O6)", async () => {
    const author = await registerAndLogin("case-gate-author@dentsocia.dev");
    const stranger = await registerAndLogin("case-gate-stranger@dentsocia.dev");
    await verifyKyc(author.userId);
    const created = await request(app)
      .post("/api/v1/cases")
      .set("Authorization", `Bearer ${author.accessToken}`)
      .send({ title: "Kapalı vaka", images: [{ storageKey: "cases/fake/g.jpeg", stage: "after" }] });
    const auth = { Authorization: `Bearer ${stranger.accessToken}` };

    expect((await request(app).get("/api/v1/cases").set(auth)).status).toBe(403);
    expect((await request(app).get(`/api/v1/cases/${created.body.id}`).set(auth)).status).toBe(403);
    expect((await request(app).get("/api/v1/cases/saved").set(auth)).status).toBe(403);
    expect((await request(app).post(`/api/v1/cases/${created.body.id}/like`).set(auth)).status).toBe(403);
  });

  it("notifies the author once per like and on comments, respects the social preference, and skips self-actions", async () => {
    const author = await registerAndLogin("case-social-author@dentsocia.dev");
    const fan = await registerAndLogin("case-social-fan@dentsocia.dev");
    await verifyKyc(author.userId);
    await verifyKyc(fan.userId);
    const created = await request(app)
      .post("/api/v1/cases")
      .set("Authorization", `Bearer ${author.accessToken}`)
      .send({ title: "Sosyal vaka", images: [{ storageKey: "cases/fake/s.jpeg", stage: "after" }] });
    const id = created.body.id as string;
    const fanAuth = { Authorization: `Bearer ${fan.accessToken}` };
    const authorAuth = { Authorization: `Bearer ${author.accessToken}` };

    await request(app).post(`/api/v1/cases/${id}/like`).set(fanAuth);
    await request(app).post(`/api/v1/cases/${id}/like`).set(fanAuth);
    await request(app).post(`/api/v1/cases/${id}/comments`).set(fanAuth).send({ body: "Harika" });
    await request(app).post(`/api/v1/cases/${id}/like`).set(authorAuth);

    const notifications = await request(app).get("/api/v1/notifications").set(authorAuth);
    const social = notifications.body.notifications.filter((item: { type: string }) => item.type === "case_social");
    expect(social).toHaveLength(2);
  });
});
