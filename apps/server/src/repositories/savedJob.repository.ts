import type { Types } from "mongoose";
import { SavedJobModel } from "../models/SavedJob";

export function saveJob(userId: Types.ObjectId, jobId: Types.ObjectId) {
  return SavedJobModel.findOneAndUpdate({ userId, jobId }, { $setOnInsert: { userId, jobId } }, { upsert: true, new: true, setDefaultsOnInsert: true });
}
export function removeSavedJob(userId: Types.ObjectId, jobId: Types.ObjectId) {
  return SavedJobModel.findOneAndDelete({ userId, jobId });
}
export function listSavedJobs(userId: Types.ObjectId) {
  return SavedJobModel.find({ userId }).sort({ createdAt: -1 }).populate({ path: "jobId", populate: { path: "employerId", select: "email showcase.displayName showcase.avatarKey" } });
}
