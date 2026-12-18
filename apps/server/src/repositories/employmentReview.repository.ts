import { Types } from "mongoose";
import { EmploymentReviewModel } from "../models/EmploymentReview";

export function listByCandidate(candidateId: string) {
  return EmploymentReviewModel.find({ candidateId: new Types.ObjectId(candidateId) }).sort({ createdAt: -1 });
}
export function findByCandidateAndJob(candidateId: string, jobId: string) {
  return EmploymentReviewModel.findOne({ candidateId: new Types.ObjectId(candidateId), jobId: new Types.ObjectId(jobId) });
}
export function reviseRejected(id: string, rating: number, comment: string) {
  return EmploymentReviewModel.findOneAndUpdate({ _id: new Types.ObjectId(id), status: "rejected" }, { rating, comment, status: "pending", reviewNote: "" }, { new: true });
}
export function createReview(data: { jobId: string; candidateId: string; employerId: string; jobTitle: string; rating: number; comment: string }) {
  return EmploymentReviewModel.create({ ...data, jobId: new Types.ObjectId(data.jobId), candidateId: new Types.ObjectId(data.candidateId), employerId: new Types.ObjectId(data.employerId) });
}
export function listPending() { return EmploymentReviewModel.find({ status: "pending" }).sort({ createdAt: 1 }).limit(100); }
export function moderate(id: string, status: "approved" | "rejected", reviewNote: string) {
  return EmploymentReviewModel.findOneAndUpdate({ _id: id, status: "pending" }, { status, reviewNote }, { new: true });
}
