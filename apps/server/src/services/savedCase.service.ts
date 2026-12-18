import { Types } from "mongoose";
import { CaseModel } from "../models/Case";
import * as savedCaseRepo from "../repositories/savedCase.repository";
import { createDownloadUrl } from "../config/storage";
import { resolveUserSummary, type UserSummarySource } from "../utils/userSummary";
import { HttpError } from "../utils/httpError";
import { findUserById } from "../repositories/user.repository";
import { CANDIDATE_ROLES } from "@dentsocia/shared-constants";

export async function listMySavedCases(userId: string) {
  const viewer = await findUserById(userId);
  const canSeeColleagueCases = Boolean(viewer && viewer.kycLevel >= 1 && (CANDIDATE_ROLES as readonly string[]).includes(viewer.role));
  const saved = await savedCaseRepo.listSavedCases(new Types.ObjectId(userId));
  const items = await Promise.all(saved.map(async record => {
    const item = record.caseId as unknown as {
      _id: Types.ObjectId; title: string; description: string; specialties: string[]; sharingScope?: string;
      images: { storageKey: string; stage: string }[]; userId: UserSummarySource; createdAt: Date;
    } | null;
    if (!item) return null;
    if (item.sharingScope !== "public" && !canSeeColleagueCases) return null;
    const author = await resolveUserSummary(item.userId);
    const images = await Promise.all(item.images.map(async image => ({ stage: image.stage, url: await createDownloadUrl(image.storageKey) })));
    return { id: item._id.toString(), title: item.title, description: item.description, specialties: item.specialties, images, author, createdAt: item.createdAt, savedAt: record.createdAt };
  }));
  return items.filter((item): item is NonNullable<typeof item> => item !== null);
}

export async function saveCaseForUser(userId: string, caseId: string) {
  if (!Types.ObjectId.isValid(caseId)) throw new HttpError("Vaka bulunamadı", 404);
  const exists = await CaseModel.exists({ _id: caseId });
  if (!exists) throw new HttpError("Vaka bulunamadı", 404);
  await savedCaseRepo.saveCase(new Types.ObjectId(userId), new Types.ObjectId(caseId));
  return { saved: true, caseId };
}

export async function unsaveCaseForUser(userId: string, caseId: string) {
  if (!Types.ObjectId.isValid(caseId)) throw new HttpError("Vaka bulunamadı", 404);
  await savedCaseRepo.removeSavedCase(new Types.ObjectId(userId), new Types.ObjectId(caseId));
  return { saved: false, caseId };
}

export async function getSavedCaseIds(userId: string, caseIds: string[]) {
  const validIds = caseIds.filter(Types.ObjectId.isValid).map(id => new Types.ObjectId(id));
  const records = await savedCaseRepo.listSavedCaseIds(new Types.ObjectId(userId), validIds);
  return records.map(record => record.caseId.toString());
}
