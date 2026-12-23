import { Types } from "mongoose";
import { z } from "zod";
import { EmploymentReviewModel, EMPLOYMENT_MILESTONES, EMPLOYMENT_EXPERIENCES, type EmploymentReview } from "../models/EmploymentReview";
import { ApplicationModel } from "../models/Application";
import { JobModel } from "../models/Job";
import { findUserById } from "../repositories/user.repository";
import { resolveUserSummary, type UserSummarySource } from "../utils/userSummary";
import { HttpError } from "../utils/httpError";

export const createEmploymentReviewSchema = z
  .object({
    applicationId: z.string().regex(/^[a-f\d]{24}$/i),
    milestone: z.enum(EMPLOYMENT_MILESTONES),
    experience: z.enum(EMPLOYMENT_EXPERIENCES),
    comment: z.string().trim().max(500).default(""),
    anonymous: z.boolean().default(true),
  })
  .strict();

export const updateEmploymentReviewSchema = z
  .object({
    experience: z.enum(EMPLOYMENT_EXPERIENCES).optional(),
    comment: z.string().trim().max(500).optional(),
    anonymous: z.boolean().optional(),
  })
  .strict();

export const moderateEmploymentReviewSchema = z.object({ decision: z.enum(["published", "rejected"]) }).strict();

type ReviewDoc = EmploymentReview & { _id: Types.ObjectId };

function serializeOwn(review: ReviewDoc, orgName: string) {
  return {
    id: review._id.toString(),
    applicationId: review.applicationId.toString(),
    orgId: review.orgId.toString(),
    orgName,
    milestone: review.milestone,
    experience: review.experience,
    comment: review.comment,
    anonymous: review.anonymous,
    status: review.status,
    createdAt: review.createdAt,
  };
}

async function orgNameOf(orgId: Types.ObjectId) {
  const org = await findUserById(orgId.toString());
  return org ? (await resolveUserSummary(org as unknown as UserSummarySource)).displayName : "";
}

export async function createEmploymentReview(userId: string, input: z.infer<typeof createEmploymentReviewSchema>) {
  const application = await ApplicationModel.findById(input.applicationId);
  // Yalnızca kabul edilmiş kendi başvurusu için yorum yazılabilir (yoksa 404: başkasının başvurusunu sızdırma).
  if (!application || application.applicantId.toString() !== userId) {
    throw new HttpError("Başvuru bulunamadı", 404);
  }
  if (application.status !== "accepted") {
    throw new HttpError("Yalnızca kabul edilen başvurular için yorum yazabilirsin", 403);
  }
  const job = await JobModel.findById(application.jobId);
  if (!job) throw new HttpError("İlan bulunamadı", 404);

  try {
    const created = await EmploymentReviewModel.create({
      applicationId: application._id,
      orgId: job.employerId,
      authorId: new Types.ObjectId(userId),
      milestone: input.milestone,
      experience: input.experience,
      comment: input.comment,
      anonymous: input.anonymous,
    });
    return serializeOwn(created, await orgNameOf(job.employerId));
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw new HttpError("Bu dönem için zaten yorum yazdın", 409);
    }
    throw error;
  }
}

export async function listMyEmploymentReviews(userId: string) {
  const reviews = await EmploymentReviewModel.find({ authorId: new Types.ObjectId(userId) }).sort({ createdAt: -1 });
  return Promise.all(reviews.map(async (review) => serializeOwn(review, await orgNameOf(review.orgId))));
}

export async function updateEmploymentReview(userId: string, id: string, patch: z.infer<typeof updateEmploymentReviewSchema>) {
  const review = await EmploymentReviewModel.findById(id);
  if (!review || review.authorId.toString() !== userId) throw new HttpError("Yorum bulunamadı", 404);
  // Yayına çıkan yorum "yayından sonra kaldırılabilir" — düzenleme yalnızca incelemedeyken.
  if (review.status !== "pending") throw new HttpError("Yalnızca incelemedeki yorum düzenlenebilir", 409);
  Object.assign(review, patch);
  await review.save();
  return serializeOwn(review, await orgNameOf(review.orgId));
}

export async function deleteEmploymentReview(userId: string, id: string) {
  const review = await EmploymentReviewModel.findById(id);
  if (!review || review.authorId.toString() !== userId) throw new HttpError("Yorum bulunamadı", 404);
  await review.deleteOne();
}

export async function listPublishedForOrg(orgId: string) {
  const reviews = await EmploymentReviewModel.find({ orgId: new Types.ObjectId(orgId), status: "published" }).sort({ createdAt: -1 }).limit(50);
  return Promise.all(
    reviews.map(async (review) => {
      const author = review.anonymous ? null : await findUserById(review.authorId.toString());
      return {
        id: review._id.toString(),
        milestone: review.milestone,
        experience: review.experience,
        comment: review.comment,
        createdAt: review.createdAt,
        author: author ? await resolveUserSummary(author as unknown as UserSummarySource) : null,
      };
    }),
  );
}

export async function listPendingForAdmin() {
  const reviews = await EmploymentReviewModel.find({ status: "pending" }).sort({ createdAt: 1 }).limit(100);
  return Promise.all(
    reviews.map(async (review) => ({ ...serializeOwn(review, await orgNameOf(review.orgId)), authorId: review.authorId.toString() })),
  );
}

export async function moderateEmploymentReview(adminId: string, id: string, decision: "published" | "rejected") {
  const review = await EmploymentReviewModel.findById(id);
  if (!review) throw new HttpError("Yorum bulunamadı", 404);
  review.status = decision;
  review.moderatedBy = new Types.ObjectId(adminId);
  review.moderatedAt = new Date();
  await review.save();
  return serializeOwn(review, await orgNameOf(review.orgId));
}
