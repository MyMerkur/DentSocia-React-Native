import { MongoMemoryServer } from "mongodb-memory-server";
import type { Express } from "express";
import mongoose from "mongoose";
import request from "supertest";

let mongoServer: MongoMemoryServer;
let app: Express;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.ATLAS_URI_DEV = mongoServer.getUri();
  process.env.JWT_ACCESS_SECRET = "test-access-secret";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
  process.env.FIELD_ENCRYPTION_KEY = "test-field-encryption-key-32-bytes!!";
  process.env.AUTH_RATE_LIMIT_MAX = "1000";

  const { connectDB } = await import("./config/db");
  await connectDB();
  app = (await import("./app")).default;
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe("Account lockout", () => {
  const credentials = { email: "lockout@dentsocia.dev", password: "Supersecret123", role: "hekim" as const };

  beforeAll(async () => {
    await request(app).post("/api/v1/auth/register").send(credentials);
  });

  it("locks the account after 5 failed login attempts", async () => {
    for (let i = 0; i < 5; i += 1) {
      const response = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: credentials.email, password: "WrongPassword1" });
      expect(response.status).toBe(401);
    }

    const lockedResponse = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: credentials.email, password: credentials.password });
    expect(lockedResponse.status).toBe(423);
  });
});

describe("Registration profile fields", () => {
  it("stores displayName and city from the register body and rejects a one-letter name", async () => {
    const created = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "named@dentsocia.dev", password: "Supersecret123", role: "hekim", displayName: "Ayşe Yılmaz", city: "İzmir" });
    expect(created.status).toBe(201);
    const me = await request(app).get("/api/v1/users/me").set("Authorization", `Bearer ${created.body.accessToken}`);
    expect(me.body.showcase.displayName).toBe("Ayşe Yılmaz");
    expect(me.body.showcase.city).toBe("İzmir");

    const bad = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "short@dentsocia.dev", password: "Supersecret123", role: "hekim", displayName: "A" });
    expect(bad.status).toBe(400);
  });
});

describe("Education on the career profile", () => {
  async function token(email: string) {
    const created = await request(app).post("/api/v1/auth/register").send({ email, password: "Supersecret123", role: "hekim" });
    return { header: `Bearer ${created.body.accessToken}`, id: created.body.user.id as string };
  }

  it("defaults to [] for legacy users, saves valid entries, rejects bad years and over-long lists", async () => {
    const { header } = await token("edu-main@dentsocia.dev");
    const before = await request(app).get("/api/v1/users/me").set("Authorization", header);
    expect(before.body.career.education).toEqual([]);

    const saved = await request(app)
      .patch("/api/v1/users/me/career")
      .set("Authorization", header)
      .send({ education: [{ institution: "Ege Üniversitesi", program: "Diş Hekimliği", graduationYear: 2022 }] });
    expect(saved.status).toBe(200);
    expect(saved.body.career.education).toEqual([{ institution: "Ege Üniversitesi", program: "Diş Hekimliği", graduationYear: 2022 }]);

    const badYear = await request(app)
      .patch("/api/v1/users/me/career")
      .set("Authorization", header)
      .send({ education: [{ institution: "X", program: "Y", graduationYear: 1800 }] });
    expect(badYear.status).toBe(400);
    const empty = await request(app)
      .patch("/api/v1/users/me/career")
      .set("Authorization", header)
      .send({ education: [{ institution: " ", program: "Y" }] });
    expect(empty.status).toBe(400);
    const tooMany = await request(app)
      .patch("/api/v1/users/me/career")
      .set("Authorization", header)
      .send({ education: Array.from({ length: 11 }, () => ({ institution: "A", program: "B" })) });
    expect(tooMany.status).toBe(400);

    const cleared = await request(app).patch("/api/v1/users/me/career").set("Authorization", header).send({ education: [] });
    expect(cleared.body.career.education).toEqual([]);
  });

  it("shows education on the public profile but hides it in hidden-search mode", async () => {
    const owner = await token("edu-public@dentsocia.dev");
    const viewer = await token("edu-viewer@dentsocia.dev");
    await request(app)
      .patch("/api/v1/users/me/career")
      .set("Authorization", owner.header)
      .send({ education: [{ institution: "Ege Üniversitesi", program: "Diş Hekimliği", graduationYear: 2022 }] });

    const visible = await request(app).get(`/api/v1/profiles/${owner.id}`).set("Authorization", viewer.header);
    expect(visible.body.education).toHaveLength(1);

    await request(app).patch("/api/v1/users/me/career").set("Authorization", owner.header).send({ hiddenSearch: true });
    const hidden = await request(app).get(`/api/v1/profiles/${owner.id}`).set("Authorization", viewer.header);
    expect(hidden.body.education).toEqual([]);
  });
});

describe("password change via e-mail code", () => {
  async function register(email: string) {
    const response = await request(app).post("/api/v1/auth/register").send({ email, password: "Supersecret123", role: "hekim" });
    return response.body.accessToken as string;
  }
  async function readCode(userEmail: string) {
    const { PasswordChangeCodeModel } = await import("./models/PasswordChangeCode");
    const { UserModel } = await import("./models/User");
    const user = await UserModel.findOne({ email: userEmail });
    // Kod saklanmaz; test için bilinen bir kod yazıp özetini kaydediyoruz.
    const { sha256Hex } = await import("./utils/hash");
    await PasswordChangeCodeModel.updateOne({ userId: user!._id }, { codeHash: sha256Hex(`${user!._id}:123456`) });
  }

  it("rejects without auth", async () => {
    const response = await request(app).post("/api/v1/users/me/password/request-code");
    expect(response.status).toBe(401);
  });

  it("changes password with a valid code, rejects wrong code, old password stops working", async () => {
    const token = await register("pwchange@dentsocia.dev");
    const requested = await request(app).post("/api/v1/users/me/password/request-code").set("Authorization", `Bearer ${token}`);
    expect(requested.status).toBe(200);
    await readCode("pwchange@dentsocia.dev");

    const wrong = await request(app).post("/api/v1/users/me/password/confirm").set("Authorization", `Bearer ${token}`).send({ code: "000000", newPassword: "Newsecret456" });
    expect(wrong.status).toBe(400);

    const weak = await request(app).post("/api/v1/users/me/password/confirm").set("Authorization", `Bearer ${token}`).send({ code: "123456", newPassword: "short" });
    expect(weak.status).toBe(400);

    const ok = await request(app).post("/api/v1/users/me/password/confirm").set("Authorization", `Bearer ${token}`).send({ code: "123456", newPassword: "Newsecret456" });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toBeTruthy();

    const oldLogin = await request(app).post("/api/v1/auth/login").send({ email: "pwchange@dentsocia.dev", password: "Supersecret123" });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app).post("/api/v1/auth/login").send({ email: "pwchange@dentsocia.dev", password: "Newsecret456" });
    expect(newLogin.status).toBe(200);

    const reuse = await request(app).post("/api/v1/users/me/password/confirm").set("Authorization", `Bearer ${ok.body.accessToken}`).send({ code: "123456", newPassword: "Another789a" });
    expect(reuse.status).toBe(400);
  });

  it("limits attempts and enforces resend cooldown", async () => {
    const token = await register("pwattempts@dentsocia.dev");
    await request(app).post("/api/v1/users/me/password/request-code").set("Authorization", `Bearer ${token}`);
    const again = await request(app).post("/api/v1/users/me/password/request-code").set("Authorization", `Bearer ${token}`);
    expect(again.status).toBe(429);
    for (let i = 0; i < 5; i += 1) {
      await request(app).post("/api/v1/users/me/password/confirm").set("Authorization", `Bearer ${token}`).send({ code: "111111", newPassword: "Newsecret456" });
    }
    const locked = await request(app).post("/api/v1/users/me/password/confirm").set("Authorization", `Bearer ${token}`).send({ code: "111111", newPassword: "Newsecret456" });
    expect(locked.status).toBe(429);
  });

  it("rejects a register invite code while instructorEconomy is off", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({ email: "invite-reg@dentsocia.dev", password: "Supersecret123", role: "hekim", inviteCode: "abcdefgh-1234" });
    expect(response.status).toBe(400);
    const exists = await request(app).post("/api/v1/auth/login").send({ email: "invite-reg@dentsocia.dev", password: "Supersecret123" });
    expect(exists.status).toBe(401);
  });
});
