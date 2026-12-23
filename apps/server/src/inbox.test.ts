import { MongoMemoryServer } from "mongodb-memory-server";
import type { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";

let mongoServer: MongoMemoryServer;
let app: Express;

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
  process.env.API_RATE_LIMIT_MAX = "100000";
  process.env.MESSAGE_RATE_LIMIT_MAX = "100000";

  const { connectDB } = await import("./config/db");
  await connectDB();
  app = (await import("./app")).default;
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

async function registerAndLogin(email: string, role = "hekim") {
  const response = await request(app).post("/api/v1/auth/register").send({ email, password: "Supersecret123", role });
  return { accessToken: response.body.accessToken as string, userId: response.body.user.id as string };
}

type Account = Awaited<ReturnType<typeof registerAndLogin>>;
const auth = (account: Account) => ({ Authorization: `Bearer ${account.accessToken}` });

async function startThread(from: Account, to: Account, context?: { contextType: string; contextId: string }) {
  return request(app).post("/api/v1/inbox/threads").set(auth(from)).send({ targetUserId: to.userId, ...context });
}

async function send(from: Account, threadId: string, body: string, clientMessageId?: string) {
  return request(app).post(`/api/v1/inbox/threads/${threadId}/messages`).set(auth(from)).send({ body, ...(clientMessageId ? { clientMessageId } : {}) });
}

async function createJob(employer: Account, title = "Diş Hekimi aranıyor") {
  const { UserModel } = await import("./models/User");
  await UserModel.findByIdAndUpdate(employer.userId, { kycLevel: 3 });
  const response = await request(app).post("/api/v1/jobs").set(auth(employer)).send({ title, ...jobDefaults });
  return response.body.id as string;
}

async function createCase(author: Account, title = "İmplant vakası") {
  const { CaseModel } = await import("./models/Case");
  const created = await CaseModel.create({ userId: author.userId, title, images: [{ storageKey: "cases/x/1.jpeg", stage: "after" }] });
  return created._id.toString();
}

describe("Inbox endpoints", () => {
  it("rejects requests without an access token", async () => {
    const response = await request(app).get("/api/v1/inbox/threads");
    expect(response.status).toBe(401);
  });

  it("starts a thread and assigns category + context label from a real job", async () => {
    const employer = await registerAndLogin("inbox-employer@dentsocia.dev", "klinik");
    const doctor = await registerAndLogin("inbox-doctor@dentsocia.dev");
    const jobId = await createJob(employer);

    const response = await startThread(doctor, employer, { contextType: "job", contextId: jobId });
    expect(response.status).toBe(200);
    expect(response.body.category).toBe("job");
    expect(response.body.participant.id).toBe(employer.userId);
    expect(response.body.context).toMatchObject({ type: "job", id: jobId, label: "Diş Hekimi aranıyor" });
  });

  it("defaults to the general category when no context is given", async () => {
    const a = await registerAndLogin("inbox-general-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-general-b@dentsocia.dev");
    const response = await startThread(a, b);
    expect(response.status).toBe(200);
    expect(response.body.category).toBe("general");
    expect(response.body.context).toBeNull();
  });

  it("keeps one thread per pair PER CONTEXT: same context returns the same thread, a different context is a separate thread with its own category", async () => {
    const employer = await registerAndLogin("inbox-ctx-employer@dentsocia.dev", "klinik");
    const doctor = await registerAndLogin("inbox-ctx-doctor@dentsocia.dev");
    const jobA = await createJob(employer, "İlan A");
    const jobB = await createJob(employer, "İlan B");
    const caseId = await createCase(doctor);

    const firstA = await startThread(doctor, employer, { contextType: "job", contextId: jobA });
    const secondA = await startThread(employer, doctor, { contextType: "job", contextId: jobA });
    const forB = await startThread(doctor, employer, { contextType: "job", contextId: jobB });
    const forCase = await startThread(employer, doctor, { contextType: "case", contextId: caseId });
    const general = await startThread(doctor, employer);

    expect(secondA.body.id).toBe(firstA.body.id);
    const ids = new Set([firstA.body.id, forB.body.id, forCase.body.id, general.body.id]);
    expect(ids.size).toBe(4);
    expect(forB.body.category).toBe("job");
    expect(forCase.body.category).toBe("case");
    expect(general.body.category).toBe("general");
  });

  it("rejects invalid contexts: unknown job, foreign job, missing id, bad id", async () => {
    const employer = await registerAndLogin("inbox-bad-employer@dentsocia.dev", "klinik");
    const other = await registerAndLogin("inbox-bad-other@dentsocia.dev", "klinik");
    const doctor = await registerAndLogin("inbox-bad-doctor@dentsocia.dev");
    const foreignJob = await createJob(other);

    expect((await startThread(doctor, employer, { contextType: "job", contextId: "a".repeat(24) })).status).toBe(400);
    expect((await startThread(doctor, employer, { contextType: "job", contextId: foreignJob })).status).toBe(400);
    expect((await startThread(doctor, employer, { contextType: "job", contextId: "not-an-id" })).status).toBe(400);
    const missingId = await request(app).post("/api/v1/inbox/threads").set(auth(doctor)).send({ targetUserId: employer.userId, contextType: "job" });
    expect(missingId.status).toBe(400);
  });

  it("rejects starting a thread with yourself", async () => {
    const me = await registerAndLogin("inbox-self@dentsocia.dev");
    expect((await startThread(me, me)).status).toBe(400);
  });

  it("does not list a thread until its first message (no empty rows), then lists it", async () => {
    const a = await registerAndLogin("inbox-empty-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-empty-b@dentsocia.dev");
    const thread = await startThread(a, b);

    const before = await request(app).get("/api/v1/inbox/threads").set(auth(a));
    expect(before.body.threads.find((t: { id: string }) => t.id === thread.body.id)).toBeUndefined();

    await send(a, thread.body.id, "İlk mesaj");
    const after = await request(app).get("/api/v1/inbox/threads").set(auth(b));
    expect(after.body.threads.find((t: { id: string }) => t.id === thread.body.id)).toBeDefined();
  });

  it("sends and lists messages, trims the body and rejects empty / whitespace / >2000 chars", async () => {
    const a = await registerAndLogin("inbox-msg-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-msg-b@dentsocia.dev");
    const thread = await startThread(a, b);

    const ok = await send(a, thread.body.id, "  Merhaba!  ");
    expect(ok.status).toBe(201);
    expect(ok.body.body).toBe("Merhaba!");
    expect(ok.body.type).toBe("text");

    expect((await send(a, thread.body.id, "")).status).toBe(400);
    expect((await send(a, thread.body.id, "   \n  ")).status).toBe(400);
    expect((await send(a, thread.body.id, "x".repeat(2001))).status).toBe(400);
    expect((await send(a, thread.body.id, "x".repeat(2000))).status).toBe(201);

    const listed = await request(app).get(`/api/v1/inbox/threads/${thread.body.id}/messages`).set(auth(b));
    expect(listed.status).toBe(200);
    expect(listed.body.messages).toHaveLength(2);
  });

  it("returns a single thread (for deep links) only to its participants", async () => {
    const a = await registerAndLogin("inbox-get-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-get-b@dentsocia.dev");
    const outsider = await registerAndLogin("inbox-get-c@dentsocia.dev");
    const thread = await startThread(a, b);
    const ok = await request(app).get(`/api/v1/inbox/threads/${thread.body.id}`).set(auth(b));
    expect(ok.status).toBe(200);
    expect(ok.body.participant.id).toBe(a.userId);
    expect((await request(app).get(`/api/v1/inbox/threads/${thread.body.id}`).set(auth(outsider))).status).toBe(403);
    expect((await request(app).get(`/api/v1/inbox/threads/${"c".repeat(24)}`).set(auth(a))).status).toBe(404);
  });

  it("blocks non-participants from listing, reading, sending and marking read", async () => {
    const a = await registerAndLogin("inbox-np-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-np-b@dentsocia.dev");
    const outsider = await registerAndLogin("inbox-np-c@dentsocia.dev");
    const thread = await startThread(a, b);
    const sent = await send(a, thread.body.id, "Gizli");

    expect((await send(outsider, thread.body.id, "İzinsiz")).status).toBe(403);
    expect((await request(app).get(`/api/v1/inbox/threads/${thread.body.id}/messages`).set(auth(outsider))).status).toBe(403);
    expect((await request(app).post(`/api/v1/inbox/threads/${thread.body.id}/read`).set(auth(outsider))).status).toBe(403);
    const list = await request(app).get("/api/v1/inbox/threads").set(auth(outsider));
    expect(list.body.threads).toHaveLength(0);
    const report = await request(app).post("/api/v1/reports").set(auth(outsider)).send({ targetType: "message", targetId: sent.body.id, reason: "spam" });
    expect(report.status).toBe(403);
  });

  it("is idempotent for the same clientMessageId (retry creates no second message)", async () => {
    const a = await registerAndLogin("inbox-idem-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-idem-b@dentsocia.dev");
    const thread = await startThread(a, b);
    const { MessageModel } = await import("./models/Message");

    const first = await send(a, thread.body.id, "Tek mesaj", "client-msg-0001");
    const retry = await send(a, thread.body.id, "Tek mesaj", "client-msg-0001");
    expect(first.status).toBe(201);
    expect(retry.status).toBe(200);
    expect(retry.body.id).toBe(first.body.id);
    expect(await MessageModel.countDocuments({ threadId: thread.body.id })).toBe(1);

    // Aynı anda gelen iki istek de tek kayıt üretir.
    const [r1, r2] = await Promise.all([send(a, thread.body.id, "Yarış", "client-msg-0002"), send(a, thread.body.id, "Yarış", "client-msg-0002")]);
    expect([r1.body.id, r2.body.id].every((id) => id === r1.body.id)).toBe(true);
    expect(await MessageModel.countDocuments({ threadId: thread.body.id })).toBe(2);
  });

  it("keeps rapid consecutive messages in send order and pages with a stable cursor", async () => {
    const a = await registerAndLogin("inbox-order-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-order-b@dentsocia.dev");
    const thread = await startThread(a, b);
    for (let i = 1; i <= 35; i += 1) {
      await send(a, thread.body.id, `Mesaj ${i}`);
    }

    const page1 = await request(app).get(`/api/v1/inbox/threads/${thread.body.id}/messages`).set(auth(b));
    expect(page1.body.messages).toHaveLength(30);
    expect(page1.body.messages[0].body).toBe("Mesaj 35");
    expect(page1.body.nextCursor).toBeTruthy();

    const page2 = await request(app).get(`/api/v1/inbox/threads/${thread.body.id}/messages`).query({ cursor: page1.body.nextCursor }).set(auth(b));
    expect(page2.body.messages.map((m: { body: string }) => m.body)).toEqual(["Mesaj 5", "Mesaj 4", "Mesaj 3", "Mesaj 2", "Mesaj 1"]);
    expect(page2.body.nextCursor).toBeNull();
  });

  it("listing messages does NOT mark read; the explicit read endpoint marks only the other user's messages and updates counts", async () => {
    const a = await registerAndLogin("inbox-read-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-read-b@dentsocia.dev");
    const thread = await startThread(a, b);
    await send(a, thread.body.id, "A'dan 1");
    await send(a, thread.body.id, "A'dan 2");
    await send(b, thread.body.id, "B'den cevap");

    expect((await request(app).get("/api/v1/inbox/unread-count").set(auth(b))).body.count).toBe(1);
    await request(app).get(`/api/v1/inbox/threads/${thread.body.id}/messages`).set(auth(b));
    expect((await request(app).get("/api/v1/inbox/unread-count").set(auth(b))).body.count).toBe(1);

    const read = await request(app).post(`/api/v1/inbox/threads/${thread.body.id}/read`).set(auth(b));
    expect(read.status).toBe(200);
    expect(read.body.updated).toBe(2);
    expect(read.body.unreadThreads).toBe(0);
    expect((await request(app).get("/api/v1/inbox/unread-count").set(auth(b))).body.count).toBe(0);

    // A'nın kendi mesajı B tarafından okundu; B'nin mesajı hâlâ A için okunmamış.
    expect((await request(app).get("/api/v1/inbox/unread-count").set(auth(a))).body.count).toBe(1);
    const listForA = await request(app).get("/api/v1/inbox/threads").set(auth(a));
    expect(listForA.body.threads[0].unreadCount).toBe(1);
    const again = await request(app).post(`/api/v1/inbox/threads/${thread.body.id}/read`).set(auth(b));
    expect(again.body.updated).toBe(0);
  });

  it("lists threads sorted by last message with preview and unread counts", async () => {
    const a = await registerAndLogin("inbox-list-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-list-b@dentsocia.dev");
    const c = await registerAndLogin("inbox-list-c@dentsocia.dev");
    const t1 = await startThread(a, b);
    const t2 = await startThread(a, c);
    await send(a, t1.body.id, "Önce b");
    await send(a, t2.body.id, "Sonra c");

    const list = await request(app).get("/api/v1/inbox/threads").set(auth(a));
    expect(list.body.threads.map((t: { id: string }) => t.id)).toEqual([t2.body.id, t1.body.id]);
    await send(a, t1.body.id, "Tekrar b");
    const relist = await request(app).get("/api/v1/inbox/threads").set(auth(b));
    expect(relist.body.threads[0].lastMessagePreview).toBe("Tekrar b");
    expect(relist.body.threads[0].unreadCount).toBe(2);
  });

  it("migrates legacy threads (no threadKey, unique participantsKey) without deleting them", async () => {
    const a = await registerAndLogin("inbox-legacy-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-legacy-b@dentsocia.dev");
    const { ThreadModel, buildParticipantsKey } = await import("./models/Thread");
    const { migrateThreads } = await import("./utils/threadMigration");
    const legacy = await ThreadModel.collection.insertOne({
      participantIds: [new mongoose.Types.ObjectId(a.userId), new mongoose.Types.ObjectId(b.userId)],
      participantsKey: buildParticipantsKey(a.userId, b.userId),
      category: "general",
      contextType: null,
      contextId: null,
      lastMessageAt: new Date(),
      lastMessagePreview: "Eski mesaj",
    });

    await migrateThreads();
    const migrated = await ThreadModel.findById(legacy.insertedId);
    expect(migrated?.threadKey).toBe(`${buildParticipantsKey(a.userId, b.userId)}|general`);

    const again = await startThread(a, b);
    expect(again.body.id).toBe(legacy.insertedId.toString());
  });

  it("allows reporting the other user's message but not your own", async () => {
    const a = await registerAndLogin("inbox-report-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-report-b@dentsocia.dev");
    const thread = await startThread(a, b);
    const sent = await send(a, thread.body.id, "Uygunsuz içerik");

    const own = await request(app).post("/api/v1/reports").set(auth(a)).send({ targetType: "message", targetId: sent.body.id, reason: "spam" });
    expect(own.status).toBe(400);
    const ok = await request(app).post("/api/v1/reports").set(auth(b)).send({ targetType: "message", targetId: sent.body.id, reason: "harassment" });
    expect(ok.status).toBe(201);
  });

  it("creates new_message notifications only for the recipient, with a thread deep link and without the message text", async () => {
    const a = await registerAndLogin("inbox-notif-a@dentsocia.dev");
    const b = await registerAndLogin("inbox-notif-b@dentsocia.dev");
    const thread = await startThread(a, b);
    await send(a, thread.body.id, "Çok gizli içerik");

    const forB = await request(app).get("/api/v1/notifications").set(auth(b));
    const item = forB.body.notifications.find((n: { type: string }) => n.type === "new_message");
    expect(item.link).toEqual({ kind: "thread", id: thread.body.id });
    expect(JSON.stringify(item)).not.toContain("Çok gizli içerik");
    const forA = await request(app).get("/api/v1/notifications").set(auth(a));
    expect(forA.body.notifications.find((n: { type: string }) => n.type === "new_message")).toBeUndefined();
  });
});

describe("Interview invites in a thread (Figma O8)", () => {
  const inFuture = (hours: number) => new Date(Date.now() + hours * 3600_000).toISOString();

  async function setup(prefix: string) {
    const employer = await registerAndLogin(`${prefix}-employer@dentsocia.dev`, "klinik");
    const doctor = await registerAndLogin(`${prefix}-doctor@dentsocia.dev`);
    const jobId = await createJob(employer);
    const thread = await startThread(employer, doctor, { contextType: "job", contextId: jobId });
    return { employer, doctor, jobId, threadId: thread.body.id as string };
  }

  const invite = (account: Account, threadId: string, body: Record<string, unknown>) =>
    request(app).post(`/api/v1/inbox/threads/${threadId}/interview-invites`).set(auth(account)).send(body);
  const respond = (account: Account, messageId: string, body: Record<string, unknown>) =>
    request(app).post(`/api/v1/inbox/messages/${messageId}/interview-response`).set(auth(account)).send(body);

  it("lets an employer send an invite, stores structured payload, updates preview, and notifies the doctor", async () => {
    const { employer, doctor, jobId, threadId } = await setup("inv-create");
    const created = await invite(employer, threadId, { scheduledAt: inFuture(48), location: "Bornova, İzmir", format: "in_person", timeZone: "Europe/Istanbul" });
    expect(created.status).toBe(201);
    expect(created.body.type).toBe("interview_invite");
    expect(created.body.invite).toMatchObject({ inviterId: employer.userId, status: "pending", format: "in_person", location: "Bornova, İzmir", contextType: "job", contextId: jobId });
    expect(created.body.body).toMatch(/^Görüşme daveti: /);

    const list = await request(app).get("/api/v1/inbox/threads").set(auth(doctor));
    expect(list.body.threads[0].lastMessagePreview).toMatch(/^Görüşme daveti: /);
    const notifs = await request(app).get("/api/v1/notifications").set(auth(doctor));
    const n = notifs.body.notifications.find((x: { type: string }) => x.type === "interview_invite");
    expect(n.link).toEqual({ kind: "thread", id: threadId });
  });

  it("validates invites: employer-only, future time, location for in-person, time zone, unknown fields", async () => {
    const { employer, doctor, threadId } = await setup("inv-valid");
    expect((await invite(doctor, threadId, { scheduledAt: inFuture(24), location: "X", format: "in_person" })).status).toBe(403);
    expect((await invite(employer, threadId, { scheduledAt: inFuture(-2), location: "X", format: "in_person" })).status).toBe(400);
    expect((await invite(employer, threadId, { scheduledAt: inFuture(24), location: "", format: "in_person" })).status).toBe(400);
    expect((await invite(employer, threadId, { scheduledAt: "yarın 14:00", location: "X", format: "online" })).status).toBe(400);
    expect((await invite(employer, threadId, { scheduledAt: inFuture(24), location: "", format: "online", timeZone: "Mars/Olympus" })).status).toBe(400);
    expect((await invite(employer, threadId, { scheduledAt: inFuture(24), location: "", format: "online", extra: 1 })).status).toBe(400);
    expect((await invite(employer, threadId, { scheduledAt: inFuture(24), location: "", format: "online" })).status).toBe(201);
  });

  it("lets the recipient accept exactly once; the inviter cannot answer their own invite; outsiders are rejected", async () => {
    const { employer, doctor, threadId } = await setup("inv-accept");
    const outsider = await registerAndLogin("inv-accept-outsider@dentsocia.dev");
    const created = await invite(employer, threadId, { scheduledAt: inFuture(30), location: "", format: "online" });
    const id = created.body.id as string;

    expect((await respond(employer, id, { action: "accept" })).status).toBe(403);
    expect((await respond(outsider, id, { action: "accept" })).status).toBe(403);
    const accepted = await respond(doctor, id, { action: "accept" });
    expect(accepted.status).toBe(200);
    expect(accepted.body.invite.status).toBe("accepted");
    expect((await respond(doctor, id, { action: "accept" })).status).toBe(409);
    expect((await respond(doctor, id, { action: "propose_alternative", alternativeAt: inFuture(60) })).status).toBe(409);

    const forEmployer = await request(app).get(`/api/v1/inbox/threads/${threadId}/messages`).set(auth(employer));
    expect(forEmployer.body.messages[0].invite.status).toBe("accepted");
    const notifs = await request(app).get("/api/v1/notifications").set(auth(employer));
    expect(notifs.body.notifications.some((x: { body: string }) => /kabul etti/.test(x.body))).toBe(true);
  });

  it("records an alternative time request server-side, validates it and shows the same state to both", async () => {
    const { employer, doctor, threadId } = await setup("inv-alt");
    const created = await invite(employer, threadId, { scheduledAt: inFuture(30), location: "Konak", format: "in_person" });
    const id = created.body.id as string;

    expect((await respond(doctor, id, { action: "propose_alternative" })).status).toBe(400);
    expect((await respond(doctor, id, { action: "propose_alternative", alternativeAt: inFuture(-3) })).status).toBe(400);
    expect((await respond(doctor, id, { action: "propose_alternative", alternativeAt: created.body.invite.scheduledAt })).status).toBe(400);

    const alternative = inFuture(80);
    const proposed = await respond(doctor, id, { action: "propose_alternative", alternativeAt: alternative });
    expect(proposed.status).toBe(200);
    expect(proposed.body.invite.status).toBe("reschedule_requested");
    expect(new Date(proposed.body.invite.alternativeAt).toISOString()).toBe(alternative);

    for (const viewer of [employer, doctor]) {
      const listed = await request(app).get(`/api/v1/inbox/threads/${threadId}/messages`).set(auth(viewer));
      expect(listed.body.messages[0].invite).toMatchObject({ status: "reschedule_requested" });
    }
  });

  it("rejects a response to a plain text message or an unknown message", async () => {
    const { employer, doctor, threadId } = await setup("inv-text");
    const text = await send(employer, threadId, "Merhaba");
    expect((await respond(doctor, text.body.id, { action: "accept" })).status).toBe(404);
    expect((await respond(doctor, "b".repeat(24), { action: "accept" })).status).toBe(404);
  });
});
