import type { Types } from "mongoose";
import { SavedCaseModel } from "../models/SavedCase";

export function saveCase(userId: Types.ObjectId, caseId: Types.ObjectId) {
  return SavedCaseModel.findOneAndUpdate(
    { userId, caseId },
    { $setOnInsert: { userId, caseId } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

export function removeSavedCase(userId: Types.ObjectId, caseId: Types.ObjectId) {
  return SavedCaseModel.findOneAndDelete({ userId, caseId });
}

export function listSavedCases(userId: Types.ObjectId) {
  return SavedCaseModel.find({ userId })
    .sort({ createdAt: -1 })
    .populate({ path: "caseId", populate: { path: "userId", select: "email showcase.displayName showcase.avatarKey" } });
}

export function listSavedCaseIds(userId: Types.ObjectId, caseIds: Types.ObjectId[]) {
  return SavedCaseModel.find({ userId, caseId: { $in: caseIds } }).select("caseId");
}
