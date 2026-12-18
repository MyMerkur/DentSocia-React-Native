import { Types } from "mongoose";
import { JobModel, type Job } from "../models/Job";
import { findUserById } from "../repositories/user.repository";
import * as savedJobRepo from "../repositories/savedJob.repository";
import { resolveUserSummary, type UserSummarySource } from "../utils/userSummary";
import { HttpError } from "../utils/httpError";
import { CANDIDATE_ROLES } from "@dentsocia/shared-constants";

export async function listMySavedJobs(userId: string) {
  const saved = await savedJobRepo.listSavedJobs(new Types.ObjectId(userId));
  const items = await Promise.all(saved.map(async record => {
    const job = record.jobId as unknown as (Job & { _id: Types.ObjectId; employerId: UserSummarySource }) | null;
    if (!job) return null;
    const employer = await resolveUserSummary(job.employerId);
    return {
      id: job._id.toString(), title: job.title, description: job.description, location: job.location,
      specialties: job.specialties ?? [], status: job.status, position: job.position ?? null,
      branch: job.branch ?? null, workType: job.workType ?? null, workDays: job.workDays ?? [],
      workHoursStart: job.workHoursStart ?? "", workHoursEnd: job.workHoursEnd ?? "",
      paymentModel: job.paymentModel ?? null, experienceLevel: job.experienceLevel ?? null,
      hasSgk: job.hasSgk ?? null, salaryMin: job.salaryMin ?? null, salaryMax: job.salaryMax ?? null,
      salaryType: job.salaryType ?? null, premiumPercentage: job.premiumPercentage ?? null,
      clinicAmenities: job.clinicAmenities ?? [], unitCount: job.unitCount ?? null,
      employeeDentistCount: job.employeeDentistCount ?? null,
      isTransparent: job.salaryMin != null || job.salaryMax != null,
      expiresAt: job.expiresAt ?? null, closeReason: job.closeReason ?? null,
      filledApplicationId: job.filledApplicationId?.toString() ?? null, employer,
      createdAt: job.createdAt, savedAt: record.createdAt,
    };
  }));
  return items.filter((item): item is NonNullable<typeof item> => item !== null);
}

export async function saveJobForUser(userId: string, jobId: string) {
  const user = await findUserById(userId);
  if (!user || !(CANDIDATE_ROLES as readonly string[]).includes(user.role)) throw new HttpError("İlan kaydetme sadece bireysel hesaplar için kullanılabilir", 403);
  if (!Types.ObjectId.isValid(jobId) || !(await JobModel.exists({ _id: jobId }))) throw new HttpError("İlan bulunamadı", 404);
  await savedJobRepo.saveJob(user._id, new Types.ObjectId(jobId));
  return { saved: true, jobId };
}

export async function unsaveJobForUser(userId: string, jobId: string) {
  if (!Types.ObjectId.isValid(jobId)) throw new HttpError("İlan bulunamadı", 404);
  await savedJobRepo.removeSavedJob(new Types.ObjectId(userId), new Types.ObjectId(jobId));
  return { saved: false, jobId };
}
