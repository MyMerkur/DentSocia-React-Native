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


describe("Clinic overview and applicants (Figma K1/K6)", () => {
  it("rejects non-employer accounts", async () => {
    const doctor = await registerAndLogin("clinic-nonemployer@dentsocia.dev", "hekim");
    const response = await request(app).get("/api/v1/clinic/overview").set("Authorization", `Bearer ${doctor.accessToken}`);
    expect(response.status).toBe(403);
  });

  it("aggregates pending applications, week counts and lists applicants with status filter", async () => {
    const employer = await registerAndLogin("clinic-overview@dentsocia.dev", "klinik");
    const first = await registerAndLogin("clinic-applicant-1@dentsocia.dev", "hekim");
    const second = await registerAndLogin("clinic-applicant-2@dentsocia.dev", "hekim");
    const jobId = await createJob(employer.accessToken, employer.userId);
    const auth = { Authorization: `Bearer ${employer.accessToken}` };

    const a1 = await request(app).post(`/api/v1/jobs/${jobId}/applications`).set({ Authorization: `Bearer ${first.accessToken}` }).send({});
    await request(app).post(`/api/v1/jobs/${jobId}/applications`).set({ Authorization: `Bearer ${second.accessToken}` }).send({});
    await request(app).patch(`/api/v1/applications/${a1.body.id}/status`).set(auth).send({ status: "accepted" });

    const overview = await request(app).get("/api/v1/clinic/overview").set(auth);
    expect(overview.status).toBe(200);
    expect(overview.body).toMatchObject({ openJobCount: 1, pendingApplications: 1 });
    expect(overview.body.week).toEqual({ applications: 2, accepted: 1 });
    expect(overview.body.recentApplicants).toHaveLength(1);
    expect(overview.body.daysUntilNearestClose).toBeGreaterThan(0);

    const all = await request(app).get("/api/v1/clinic/applicants").set(auth);
    expect(all.body.applicants).toHaveLength(2);
    const accepted = await request(app).get("/api/v1/clinic/applicants?status=accepted").set(auth);
    expect(accepted.body.applicants).toHaveLength(1);
    expect(accepted.body.applicants[0].jobTitle).toBe("Diş Hekimi aranıyor");
  });

  it("lists open-to-work seekers (not hidden) with their listing fields, filterable by city", async () => {
    const employer = await registerAndLogin("clinic-seekers-employer@dentsocia.dev", "klinik");
    const open = await registerAndLogin("clinic-seeker-open@dentsocia.dev", "hekim");
    const hidden = await registerAndLogin("clinic-seeker-hidden@dentsocia.dev", "hekim");
    const patch = (token: string, body: object) =>
      request(app).patch("/api/v1/users/me/career").set("Authorization", `Bearer ${token}`).send(body);
    await patch(open.accessToken, { openToWork: true, seekCities: ["İzmir"], seekWorkTypes: ["Yarı zamanlı"] });
    await patch(hidden.accessToken, { openToWork: true, hiddenSearch: true, seekCities: ["İzmir"] });
    const auth = { Authorization: `Bearer ${employer.accessToken}` };

    const all = await request(app).get("/api/v1/clinic/seekers").set(auth);
    expect(all.status).toBe(200);
    expect(all.body.seekers).toHaveLength(1);
    expect(all.body.seekers[0].seekCities).toEqual(["İzmir"]);
    expect((await request(app).get("/api/v1/clinic/seekers?city=Ankara").set(auth)).body.seekers).toHaveLength(0);
    expect((await request(app).get("/api/v1/clinic/overview").set(auth)).body.seekerCount).toBe(1);
    expect((await request(app).get("/api/v1/clinic/seekers").set({ Authorization: `Bearer ${open.accessToken}` })).status).toBe(403);
  });

  it("saves and unsaves jobs idempotently and lists them", async () => {
    const employer = await registerAndLogin("job-save-employer@dentsocia.dev", "klinik");
    const doctor = await registerAndLogin("job-save-doctor@dentsocia.dev", "hekim");
    const jobId = await createJob(employer.accessToken, employer.userId);
    const auth = { Authorization: `Bearer ${doctor.accessToken}` };

    await request(app).put(`/api/v1/jobs/${jobId}/save`).set(auth);
    expect((await request(app).put(`/api/v1/jobs/${jobId}/save`).set(auth)).status).toBe(200);
    const list = await request(app).get("/api/v1/jobs/saved").set(auth);
    expect(list.body.jobs.map((job: { id: string }) => job.id)).toEqual([jobId]);
    await request(app).delete(`/api/v1/jobs/${jobId}/save`).set(auth);
    expect((await request(app).get("/api/v1/jobs/saved").set(auth)).body.jobs).toHaveLength(0);
    expect((await request(app).put("/api/v1/jobs/64b000000000000000000000/save").set(auth)).status).toBe(404);
  });
});
