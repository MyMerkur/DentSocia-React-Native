import { Types } from "mongoose";
import { AnnouncementModel } from "../models/Announcement";
import * as repo from "../repositories/savedAnnouncement.repository";
import { HttpError } from "../utils/httpError";

export async function list(userId: string) {
  const rows = await repo.list(new Types.ObjectId(userId));
  return rows.flatMap(row => {
    const item = row.announcementId as unknown as { _id: Types.ObjectId; type: string; title: string; body: string; createdAt: Date } | null;
    return item ? [{ id: item._id.toString(), type: item.type, title: item.title, body: item.body, createdAt: item.createdAt, savedAt: row.createdAt }] : [];
  });
}
export async function save(userId: string, announcementId: string) {
  if (!Types.ObjectId.isValid(announcementId) || !(await AnnouncementModel.exists({ _id: announcementId }))) throw new HttpError("Yazı bulunamadı", 404);
  await repo.save(new Types.ObjectId(userId), new Types.ObjectId(announcementId));
  return { saved: true, announcementId };
}
export async function remove(userId: string, announcementId: string) {
  if (!Types.ObjectId.isValid(announcementId)) throw new HttpError("Yazı bulunamadı", 404);
  await repo.remove(new Types.ObjectId(userId), new Types.ObjectId(announcementId));
  return { saved: false, announcementId };
}
