import { Types } from "mongoose";
import { EMPLOYER_ROLES, CANDIDATE_ROLES } from "@dentsocia/shared-constants";
import { JobModel } from "../models/Job";
import { ApplicationModel, type ApplicationStatus } from "../models/Application";
import { UserModel } from "../models/User";
import { findUserById } from "../repositories/user.repository";
import { getUnreadThreadCount } from "./inbox.service";
import { resolveUserSummary, type UserSummarySource } from "../utils/userSummary";
import { HttpError } from "../utils/httpError";

const DAY_MS = 24 * 60 * 60 * 1000;

async function assertEmployer(userId: string) {
  const user = await findUserById(userId);
  if (!user) throw new HttpError("Kullanıcı bulunamadı", 404);
  if (!(EMPLOYER_ROLES as readonly string[]).includes(user.role)) {
    throw new HttpError("Bu uç yalnızca kurumsal hesaplar içindir", 403);
  }
  return user;
}

async function myJobIds(userId: string) {
  const jobs = await JobModel.find({ employerId: new Types.ObjectId(userId) }).select("_id title status expiresAt");
  return jobs;
}

// Figma K1 · Klinik "Bugün" ve K1b · Haftalık özet için tek uçta toplanan sayılar.
export async function getClinicOverview(userId: string) {
  await assertEmployer(userId);
  const jobs = await myJobIds(userId);
  const jobIds = jobs.map((job) => job._id);
  const now = Date.now();
  const weekAgo = new Date(now - 7 * DAY_MS);

  const [pendingCount, weekApplications, weekAccepted, unreadMessages, recent] = await Promise.all([
    ApplicationModel.countDocuments({ jobId: { $in: jobIds }, status: "pending" }),
    ApplicationModel.countDocuments({ jobId: { $in: jobIds }, createdAt: { $gte: weekAgo } }),
    ApplicationModel.countDocuments({ jobId: { $in: jobIds }, status: "accepted", updatedAt: { $gte: weekAgo } }),
    getUnreadThreadCount(userId),
    ApplicationModel.find({ jobId: { $in: jobIds }, status: "pending" }).sort({ createdAt: -1 }).limit(5).populate("applicantId"),
  ]);

  const oldestPending = await ApplicationModel.findOne({ jobId: { $in: jobIds }, status: "pending" }).sort({ createdAt: 1 });
  const openJobs = jobs.filter((job) => job.status === "open");
  const closing = openJobs.map((job) => job.expiresAt).filter((value): value is Date => Boolean(value));
  const nearestClose = closing.length > 0 ? Math.min(...closing.map((value) => value.getTime())) : null;
  const jobTitleById = new Map(jobs.map((job) => [job._id.toString(), job.title]));

  const recentApplicants = await Promise.all(
    recent.map(async (application) => ({
      id: application._id.toString(),
      jobTitle: jobTitleById.get(application.jobId.toString()) ?? "",
      createdAt: application.createdAt,
      applicant: await resolveUserSummary(application.applicantId as unknown as UserSummarySource),
    })),
  );

  return {
    openJobCount: openJobs.length,
    pendingApplications: pendingCount,
    unreadMessages,
    daysUntilNearestClose: nearestClose === null ? null : Math.max(0, Math.ceil((nearestClose - now) / DAY_MS)),
    oldestPendingDays: oldestPending ? Math.floor((now - oldestPending.createdAt.getTime()) / DAY_MS) : null,
    week: { applications: weekApplications, accepted: weekAccepted },
    seekerCount: await countSeekers(),
    expiringJobs: openJobs
      .filter((job) => job.expiresAt && job.expiresAt.getTime() - now <= 7 * DAY_MS)
      .map((job) => ({ id: job._id.toString(), title: job.title, daysLeft: Math.max(0, Math.ceil((job.expiresAt!.getTime() - now) / DAY_MS)) })),
    recentApplicants,
  };
}

// Figma K6 · Başvuranlar — tüm ilanlardaki başvurular tek listede.
export async function listClinicApplicants(userId: string, status?: ApplicationStatus) {
  await assertEmployer(userId);
  const jobs = await myJobIds(userId);
  const titleById = new Map(jobs.map((job) => [job._id.toString(), job.title]));
  const filter: Record<string, unknown> = { jobId: { $in: jobs.map((job) => job._id) } };
  if (status) filter.status = status;
  const applications = await ApplicationModel.find(filter).sort({ createdAt: -1 }).limit(100).populate("applicantId");

  const applicantIds = applications.map((application) => (application.applicantId as unknown as { _id: Types.ObjectId })._id);
  const careers = await UserModel.find({ _id: { $in: applicantIds } }).select("career kycLevel showcase.city");
  const careerById = new Map(careers.map((user) => [user._id.toString(), user]));

  return Promise.all(
    applications.map(async (application) => {
      const applicantDoc = application.applicantId as unknown as UserSummarySource & { _id: Types.ObjectId };
      const extra = careerById.get(applicantDoc._id.toString());
      return {
        id: application._id.toString(),
        jobId: application.jobId.toString(),
        jobTitle: titleById.get(application.jobId.toString()) ?? "",
        message: application.message,
        status: application.status,
        createdAt: application.createdAt,
        applicant: await resolveUserSummary(applicantDoc),
        city: extra?.showcase?.city ?? "",
        kycVerified: (extra?.kycLevel ?? 0) >= 1,
        experienceYears: extra?.career?.experienceYears ?? null,
        desiredPositions: extra?.career?.desiredPositions ?? [],
      };
    }),
  );
}

// Figma K6 · "İş arayan" çipi — açıkça iş arayan, gizli modda olmayan adaylar (H7 ilanı).
export async function listSeekers(userId: string, city?: string) {
  await assertEmployer(userId);
  const query: Record<string, unknown> = { role: { $in: CANDIDATE_ROLES }, "career.openToWork": true, "career.hiddenSearch": false };
  if (city) query["career.seekCities"] = city;
  const users = await UserModel.find(query).sort({ updatedAt: -1 }).limit(50);
  return Promise.all(
    users.map(async (user) => ({
      applicant: await resolveUserSummary(user),
      city: user.showcase.city,
      experienceYears: user.career.experienceYears,
      seekCities: user.career.seekCities,
      seekWorkTypes: user.career.seekWorkTypes,
      availableFrom: user.career.availableFrom,
      seekNote: user.career.seekNote,
      kycVerified: user.kycLevel >= 1,
    })),
  );
}

export async function countSeekers(): Promise<number> {
  return UserModel.countDocuments({ role: { $in: CANDIDATE_ROLES }, "career.openToWork": true, "career.hiddenSearch": false });
}
