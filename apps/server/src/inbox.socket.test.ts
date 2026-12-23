import { createServer, type Server as HttpServer } from "http";
import type { AddressInfo } from "net";
import { MongoMemoryServer } from "mongodb-memory-server";
import type { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";
import { io as ioClient, type Socket as ClientSocket } from "socket.io-client";

let mongoServer: MongoMemoryServer;
let app: Express;
let httpServer: HttpServer;
let baseUrl: string;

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
  const { initSockets } = await import("./sockets");

  httpServer = createServer(app);
  initSockets(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  const address = httpServer.address() as AddressInfo;
  baseUrl = `http://localhost:${address.port}`;
}, 60000);

afterAll(async () => {
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  await mongoose.disconnect();
  await mongoServer.stop();
});

async function registerAndLogin(email: string, role = "hekim") {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({ email, password: "Supersecret123", role });
  return { accessToken: response.body.accessToken as string, userId: response.body.user.id as string };
}

function connect(token: string): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const socket = ioClient(baseUrl, { auth: { token }, transports: ["websocket"] });
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", reject);
  });
}

type Account = Awaited<ReturnType<typeof registerAndLogin>>;
const auth = (account: Account) => ({ Authorization: `Bearer ${account.accessToken}` });

interface NewMessageEvent {
  threadId: string;
  message: { id: string; body: string; threadId: string; senderId: string; clientMessageId: string | null; type: string };
  thread: { id: string; lastMessagePreview: string; unreadCount: number };
  unreadThreads: number;
}

function collect<T>(socket: ClientSocket, event: string): T[] {
  const events: T[] = [];
  socket.on(event, (payload: T) => events.push(payload));
  return events;
}

const settle = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));
const sockets: ClientSocket[] = [];
async function open(account: Account) {
  const socket = await connect(account.accessToken);
  sockets.push(socket);
  return socket;
}
afterEach(() => {
  sockets.splice(0).forEach((socket) => socket.disconnect());
});

async function startThread(from: Account, to: Account) {
  const response = await request(app).post("/api/v1/inbox/threads").set(auth(from)).send({ targetUserId: to.userId });
  return response.body.id as string;
}
const post = (from: Account, threadId: string, body: string, clientMessageId?: string) =>
  request(app).post(`/api/v1/inbox/threads/${threadId}/messages`).set(auth(from)).send({ body, ...(clientMessageId ? { clientMessageId } : {}) });

describe("Inbox real-time layer", () => {
  it("persists one message and delivers the SAME id/body/threadId to sender and recipient sockets", async () => {
    const a = await registerAndLogin("rt-a1@dentsocia.dev");
    const b = await registerAndLogin("rt-b1@dentsocia.dev");
    const { MessageModel } = await import("./models/Message");
    const threadId = await startThread(a, b);
    const aEvents = collect<NewMessageEvent>(await open(a), "message:new");
    const bEvents = collect<NewMessageEvent>(await open(b), "message:new");

    const sent = await post(a, threadId, "Gerçek zamanlı merhaba");
    await settle();

    expect(await MessageModel.countDocuments({ threadId })).toBe(1);
    expect(aEvents).toHaveLength(1);
    expect(bEvents).toHaveLength(1);
    for (const event of [aEvents[0]!, bEvents[0]!]) {
      expect(event.threadId).toBe(threadId);
      expect(event.message.id).toBe(sent.body.id);
      expect(event.message.body).toBe("Gerçek zamanlı merhaba");
    }
    // Her taraf KENDİ okunmamış sayısını alır.
    expect(aEvents[0]!.thread.unreadCount).toBe(0);
    expect(bEvents[0]!.thread.unreadCount).toBe(1);
    expect(bEvents[0]!.unreadThreads).toBe(1);
  });

  it("delivers to every active session of both users (multi-device)", async () => {
    const a = await registerAndLogin("rt-a2@dentsocia.dev");
    const b = await registerAndLogin("rt-b2@dentsocia.dev");
    const threadId = await startThread(a, b);
    const aEvents = [collect<NewMessageEvent>(await open(a), "message:new"), collect<NewMessageEvent>(await open(a), "message:new")];
    const bEvents = [collect<NewMessageEvent>(await open(b), "message:new"), collect<NewMessageEvent>(await open(b), "message:new")];

    const sent = await post(a, threadId, "İki cihaz");
    await settle();
    for (const events of [...aEvents, ...bEvents]) {
      expect(events).toHaveLength(1);
      expect(events[0]!.message.id).toBe(sent.body.id);
    }
  });

  it("HTTP response + own socket event do not produce a duplicate; a retry with the same clientMessageId emits nothing new", async () => {
    const a = await registerAndLogin("rt-a3@dentsocia.dev");
    const b = await registerAndLogin("rt-b3@dentsocia.dev");
    const { MessageModel } = await import("./models/Message");
    const threadId = await startThread(a, b);
    const aEvents = collect<NewMessageEvent>(await open(a), "message:new");
    const bEvents = collect<NewMessageEvent>(await open(b), "message:new");

    const first = await post(a, threadId, "Tek", "retry-key-0001");
    const retry = await post(a, threadId, "Tek", "retry-key-0001");
    await settle();

    expect(retry.body.id).toBe(first.body.id);
    expect(await MessageModel.countDocuments({ threadId })).toBe(1);
    expect(aEvents.map((e) => e.message.id)).toEqual([first.body.id]);
    expect(aEvents[0]!.message.clientMessageId).toBe("retry-key-0001");
    expect(bEvents).toHaveLength(1);
  });

  it("updates preview, order and unread for a recipient who is NOT in the thread; offline messages arrive on the next sync", async () => {
    const a = await registerAndLogin("rt-a4@dentsocia.dev");
    const b = await registerAndLogin("rt-b4@dentsocia.dev");
    const c = await registerAndLogin("rt-c4@dentsocia.dev");
    const withB = await startThread(a, b);
    const withC = await startThread(a, c);

    // B çevrimdışı: mesaj kalıcı olarak kayda geçer.
    await post(a, withB, "B çevrimdışıyken 1");
    await post(a, withC, "C'ye");
    await post(a, withB, "B çevrimdışıyken 2");

    // B bağlanıp listeyi açınca hepsini görür (soket olayları kalıcı geçmişin yerine geçmez).
    const bSocket = await open(b);
    const bEvents = collect<NewMessageEvent>(bSocket, "message:new");
    const list = await request(app).get("/api/v1/inbox/threads").set(auth(b));
    expect(list.body.threads).toHaveLength(1);
    expect(list.body.threads[0]).toMatchObject({ id: withB, lastMessagePreview: "B çevrimdışıyken 2", unreadCount: 2 });
    const messages = await request(app).get(`/api/v1/inbox/threads/${withB}/messages`).set(auth(b));
    expect(messages.body.messages.map((m: { body: string }) => m.body)).toEqual(["B çevrimdışıyken 2", "B çevrimdışıyken 1"]);

    // B canlıyken gelen yeni mesaj: preview/unread olay yükünde; liste sırası A'nın diğer sohbetinden bağımsız B için güncel.
    await post(a, withB, "Canlı 3");
    await settle();
    expect(bEvents[0]!.thread).toMatchObject({ id: withB, lastMessagePreview: "Canlı 3", unreadCount: 3 });
    expect(bEvents[0]!.unreadThreads).toBe(1);
    const aList = await request(app).get("/api/v1/inbox/threads").set(auth(a));
    expect(aList.body.threads[0].id).toBe(withB);
  });

  it("read endpoint zeroes recipient unread and notifies the sender's active sessions and the reader's other sessions", async () => {
    const a = await registerAndLogin("rt-a5@dentsocia.dev");
    const b = await registerAndLogin("rt-b5@dentsocia.dev");
    const threadId = await startThread(a, b);
    const m1 = await post(a, threadId, "Oku 1");
    const m2 = await post(a, threadId, "Oku 2");
    type ReadEvent = { threadId: string; readerId: string; messageIds: string[]; unreadCount: number; unreadThreads: number };
    const aRead = [collect<ReadEvent>(await open(a), "message:read"), collect<ReadEvent>(await open(a), "message:read")];
    const bOtherDevice = collect<ReadEvent>(await open(b), "message:read");

    const result = await request(app).post(`/api/v1/inbox/threads/${threadId}/read`).set(auth(b));
    await settle();
    expect(result.body.updated).toBe(2);

    for (const events of aRead) {
      expect(events).toHaveLength(1);
      expect(events[0]!.readerId).toBe(b.userId);
      expect(events[0]!.messageIds.sort()).toEqual([m1.body.id, m2.body.id].sort());
    }
    expect(bOtherDevice).toHaveLength(1);
    expect(bOtherDevice[0]).toMatchObject({ unreadCount: 0, unreadThreads: 0 });
    expect((await request(app).get("/api/v1/inbox/unread-count").set(auth(b))).body.count).toBe(0);
  });

  it("emits invite creation and response to both users' sessions", async () => {
    const employer = await registerAndLogin("rt-employer6@dentsocia.dev", "klinik");
    const doctor = await registerAndLogin("rt-doctor6@dentsocia.dev");
    const threadId = await startThread(employer, doctor);
    const doctorNew = collect<NewMessageEvent>(await open(doctor), "message:new");
    const employerUpdated = collect<{ message: { id: string; invite: { status: string } } }>(await open(employer), "message:updated");
    const doctorUpdated = collect<{ message: { id: string; invite: { status: string } } }>(await open(doctor), "message:updated");

    const created = await request(app)
      .post(`/api/v1/inbox/threads/${threadId}/interview-invites`)
      .set(auth(employer))
      .send({ scheduledAt: new Date(Date.now() + 86400_000).toISOString(), location: "", format: "online" });
    await settle();
    expect(doctorNew[0]!.message).toMatchObject({ id: created.body.id, type: "interview_invite" });

    await request(app).post(`/api/v1/inbox/messages/${created.body.id}/interview-response`).set(auth(doctor)).send({ action: "accept" });
    await settle();
    expect(employerUpdated[0]!.message).toMatchObject({ id: created.body.id, invite: { status: "accepted" } });
    expect(doctorUpdated[0]!.message.invite.status).toBe("accepted");
  });

  it("rejects a socket connection without a valid token", async () => {
    await expect(connect("invalid-token")).rejects.toBeDefined();
  });
});
