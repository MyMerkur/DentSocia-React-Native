import { MongoMemoryServer } from "mongodb-memory-server";
import type { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";

let mongoServer: MongoMemoryServer;
let app: Express;

// PRD v3 §8.1 required fields — createJobSchema rejects a bare {title} payload now.
const jobDefaults = {
  description: "Yarı zamanlı çalışacak diş hekimi arıyoruz.",
  location: "İstanbul",
  position: "Diş hekimi",
  branch: "Fark etmez",
  workType: "Tam zamanlı",
  workDays: ["Pazartesi", "Salı"],
  workHoursStart: "09:00",
  workHoursEnd: "18:00",
  paymentModel: "Sabit maaş",
  experienceLevel: "1-3 yıl",
  hasSgk: true,
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.ATLAS_URI_DEV = mongoServer.getUri();
  process.env.JWT_ACCESS_SECRET = "test-access-secret";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
  process.env.FIELD_ENCRYPTION_KEY = "test-field-encryption-key-32-bytes!!";
  process.env.AUTH_RATE_LIMIT_MAX = "1000";
  process.env.ADMIN_EMAILS = "review-admin@dentsocia.dev";

  const { connectDB } = await import("./config/db");
  await connectDB();
  app = (await import("./app")).default;
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

async function registerAndLogin(email: string, role = "hekim") {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({ email, password: "Supersecret123", role });
  return { accessToken: response.body.accessToken as string, userId: response.body.user.id as string };
}

async function verifyOrgKyc(userId: string) {
  const { UserModel } = await import("./models/User");
  await UserModel.findByIdAndUpdate(userId, { kycLevel: 3 });
}

async function createJob(accessToken: string, employerId: string, title = "Diş Hekimi aranıyor") {
  await verifyOrgKyc(employerId);
  const response = await request(app)
    .post("/api/v1/jobs")
    .set("Authorization", `Bearer ${accessToken}`)
    .send({ title, ...jobDefaults });
  return response.body.id as string;
}


async function acceptedApplication(suffix: string) {
  const employer = await registerAndLogin(`er-employer-${suffix}@dentsocia.dev`, "klinik");
  const candidate = await registerAndLogin(`er-candidate-${suffix}@dentsocia.dev`, "hekim");
  const jobId = await createJob(employer.accessToken, employer.userId);
  const applied = await request(app)
    .post(`/api/v1/jobs/${jobId}/applications`)
    .set("Authorization", `Bearer ${candidate.accessToken}`)
    .send({});
  return { employer, candidate, applicationId: applied.body.id as string };
}

async function accept(employerToken: string, applicationId: string) {
  return request(app)
    .patch(`/api/v1/applications/${applicationId}/status`)
    .set("Authorization", `Bearer ${employerToken}`)
    .send({ status: "accepted" });
}

describe("Employment reviews (Figma H8/H8b)", () => {
  it("blocks reviews for applications that are not accepted, then lets the accepted applicant write one", async () => {
    const { employer, candidate, applicationId } = await acceptedApplication("flow");
    const payload = { applicationId, milestone: "month_1", experience: "as_expected", comment: "Hasta yoğunluğu iyi.", anonymous: true };

    const early = await request(app).post("/api/v1/employment-reviews").set("Authorization", `Bearer ${candidate.accessToken}`).send(payload);
    expect(early.status).toBe(403);

    const accepted = await accept(employer.accessToken, applicationId);
    expect(accepted.status).toBe(200);

    const created = await request(app).post("/api/v1/employment-reviews").set("Authorization", `Bearer ${candidate.accessToken}`).send(payload);
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("pending");

    const duplicate = await request(app).post("/api/v1/employment-reviews").set("Authorization", `Bearer ${candidate.accessToken}`).send(payload);
    expect(duplicate.status).toBe(409);

    const stranger = await registerAndLogin("er-stranger@dentsocia.dev");
    const foreign = await request(app).post("/api/v1/employment-reviews").set("Authorization", `Bearer ${stranger.accessToken}`).send(payload);
    expect(foreign.status).toBe(404);

    const edited = await request(app)
      .patch(`/api/v1/employment-reviews/${created.body.id}`)
      .set("Authorization", `Bearer ${candidate.accessToken}`)
      .send({ comment: "Düzeltilmiş yorum" });
    expect(edited.body.comment).toBe("Düzeltilmiş yorum");

    const mine = await request(app).get("/api/v1/employment-reviews/mine").set("Authorization", `Bearer ${candidate.accessToken}`);
    expect(mine.body.reviews).toHaveLength(1);
  });

  it("publishes only after admin approval and hides the author when anonymous", async () => {
    const { employer, candidate, applicationId } = await acceptedApplication("moderate");
    await accept(employer.accessToken, applicationId);
    const created = await request(app)
      .post("/api/v1/employment-reviews")
      .set("Authorization", `Bearer ${candidate.accessToken}`)
      .send({ applicationId, milestone: "first_day", experience: "better", comment: "Ekip destekleyici.", anonymous: true });
    const reviewId = created.body.id as string;

    const before = await request(app).get(`/api/v1/orgs/${employer.userId}/employment-reviews`).set("Authorization", `Bearer ${candidate.accessToken}`);
    expect(before.body.reviews).toHaveLength(0);

    const forbidden = await request(app).post(`/api/v1/employment-reviews/${reviewId}/moderate`).set("Authorization", `Bearer ${candidate.accessToken}`).send({ decision: "published" });
    expect(forbidden.status).toBe(403);

    const admin = await registerAndLogin("review-admin@dentsocia.dev");
    const pending = await request(app).get("/api/v1/employment-reviews/pending").set("Authorization", `Bearer ${admin.accessToken}`);
    expect(pending.body.reviews.map((item: { id: string }) => item.id)).toContain(reviewId);

    const moderated = await request(app).post(`/api/v1/employment-reviews/${reviewId}/moderate`).set("Authorization", `Bearer ${admin.accessToken}`).send({ decision: "published" });
    expect(moderated.body.status).toBe("published");

    const after = await request(app).get(`/api/v1/orgs/${employer.userId}/employment-reviews`).set("Authorization", `Bearer ${candidate.accessToken}`);
    expect(after.body.reviews).toHaveLength(1);
    expect(after.body.reviews[0].author).toBeNull();

    const lockedEdit = await request(app).patch(`/api/v1/employment-reviews/${reviewId}`).set("Authorization", `Bearer ${candidate.accessToken}`).send({ comment: "x" });
    expect(lockedEdit.status).toBe(409);

    const removed = await request(app).delete(`/api/v1/employment-reviews/${reviewId}`).set("Authorization", `Bearer ${candidate.accessToken}`);
    expect(removed.status).toBe(204);
  });

  it("shows published reviews and response stats on the org profile, and closes a job filled outside the platform", async () => {
    const { employer, candidate, applicationId } = await acceptedApplication("orgprofile");
    await accept(employer.accessToken, applicationId);
    const created = await request(app)
      .post("/api/v1/employment-reviews")
      .set("Authorization", `Bearer ${candidate.accessToken}`)
      .send({ applicationId, milestone: "month_3", experience: "better", comment: "Prim söylendiği gibi ödendi.", anonymous: false });
    // Admin hesabı önceki testte kayıtlı; yeniden kayıt yerine giriş yap.
    const login = await request(app).post("/api/v1/auth/login").send({ email: "review-admin@dentsocia.dev", password: "Supersecret123" });
    const adminToken = login.body.accessToken as string;
    await request(app).post(`/api/v1/employment-reviews/${created.body.id}/moderate`).set("Authorization", `Bearer ${adminToken}`).send({ decision: "published" });

    const org = await request(app).get(`/api/v1/orgs/${employer.userId}`).set("Authorization", `Bearer ${candidate.accessToken}`);
    expect(org.status).toBe(200);
    expect(org.body.employmentReviews).toHaveLength(1);
    expect(org.body.employmentReviews[0].author).not.toBeNull();
    expect(org.body.averageResponseDays).toBe(0);

    const jobId = (await request(app).get("/api/v1/jobs/mine").set("Authorization", `Bearer ${employer.accessToken}`)).body.jobs[0].id as string;
    const filled = await request(app)
      .post(`/api/v1/jobs/${jobId}/mark-filled`)
      .set("Authorization", `Bearer ${employer.accessToken}`)
      .send({ applicationId: null });
    expect(filled.status).toBe(200);
    expect(filled.body.status).toBe("closed");
  });
});
