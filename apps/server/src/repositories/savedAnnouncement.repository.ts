import type { Types } from "mongoose";
import { SavedAnnouncementModel } from "../models/SavedAnnouncement";

export function save(userId: Types.ObjectId, announcementId: Types.ObjectId) {
  return SavedAnnouncementModel.findOneAndUpdate({ userId, announcementId }, { $setOnInsert: { userId, announcementId } }, { upsert: true, new: true, setDefaultsOnInsert: true });
}
export function remove(userId: Types.ObjectId, announcementId: Types.ObjectId) {
  return SavedAnnouncementModel.findOneAndDelete({ userId, announcementId });
}
export function list(userId: Types.ObjectId) {
  return SavedAnnouncementModel.find({ userId }).sort({ createdAt: -1 }).populate("announcementId");
}
