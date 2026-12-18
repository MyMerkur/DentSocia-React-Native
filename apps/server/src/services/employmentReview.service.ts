import { Types } from "mongoose";
import { PostHireVerificationModel } from "../models/PostHireVerification";
import { ApplicationModel } from "../models/Application";
import * as reviewRepo from "../repositories/employmentReview.repository";
import { HttpError } from "../utils/httpError";
import type { EmploymentReview } from "../models/EmploymentReview";

function serialize(item: EmploymentReview & { _id: Types.ObjectId }) {
  return { id: item._id.toString(), jobId: item.jobId.toString(), jobTitle: item.jobTitle, rating: item.rating, comment: item.comment, status: item.status, reviewNote: item.reviewNote ?? "", createdAt: item.createdAt };
}

export async function listMine(candidateId: string) {
  return (await reviewRepo.listByCandidate(candidateId)).map(serialize);
}

export async function submit(candidateId: string, jobId: string, rating: number, comment: string) {
  const verification = await PostHireVerificationModel.findOne({ candidateId: new Types.ObjectId(candidateId), jobId: new Types.ObjectId(jobId), status: "answered", answer: true });
  if (!verification) throw new HttpError("Yorum yazmak için işe giriş doğrulamasının tamamlanması gerekir", 403);
  const prior = await reviewRepo.findByCandidateAndJob(candidateId, jobId);
  if (prior && prior.status !== "rejected") throw new HttpError("Bu iş deneyimi için yorumun zaten incelemede veya yayınlanmış", 409);
  const application = await ApplicationModel.findOne({ applicantId: new Types.ObjectId(candidateId), jobId: new Types.ObjectId(jobId), status: "accepted" });
  if (!application) throw new HttpError("İşe alınma kaydı bulunamadı", 404);
  const review = prior
    ? await reviewRepo.reviseRejected(prior._id.toString(), rating, comment)
    : await reviewRepo.createReview({ jobId, candidateId, employerId: verification.employerId.toString(), jobTitle: verification.jobTitle, rating, comment });
  if (!review) throw new HttpError("Yorum kaydedilemedi", 409);
  return serialize(review);
}

export async function listPendingForModeration() {
  return (await reviewRepo.listPending()).map(serialize);
}

export async function moderate(id: string, status: "approved" | "rejected", reviewNote: string) {
  const updated = await reviewRepo.moderate(id, status, reviewNote);
  if (!updated) throw new HttpError("İncelemedeki yorum bulunamadı", 404);
  return serialize(updated);
}
