import { Types } from "mongoose";
import { z } from "zod";
import { createCase as createCaseRecord, listCasesPage } from "../repositories/case.repository";
import { findUserById } from "../repositories/user.repository";
import { buildCaseImageStorageKey, createDownloadUrl, createUploadUrl } from "../config/storage";
import { HttpError } from "../utils/httpError";
import { resolveUserSummary, type UserSummary, type UserSummarySource } from "../utils/userSummary";
import type { createCaseSchema } from "../validators/case.validator";
import type { saveCaseDraftSchema } from "../validators/case.validator";
import * as caseDraftRepo from "../repositories/caseDraft.repository";
import { CANDIDATE_ROLES } from "@dentsocia/shared-constants";

type CreateCaseBody = z.infer<typeof createCaseSchema>;
type SaveDraftBody = z.infer<typeof saveCaseDraftSchema>;

async function serializeDraft(draft: Awaited<ReturnType<typeof caseDraftRepo.createDraft>>) {
  return {
    id: draft._id.toString(), title: draft.title, description: draft.description,
    specialties: draft.specialties,
    patientConsentConfirmed: draft.patientConsentConfirmed,
    consentDocumentKey: draft.consentDocumentKey,
    sharingScope: draft.sharingScope,
    images: await Promise.all(draft.images.map(async image => ({ stage: image.stage, storageKey: image.storageKey, url: await createDownloadUrl(image.storageKey) }))),
    updatedAt: draft.updatedAt,
  };
}

export async function listCaseDrafts(userId: string) {
  return Promise.all((await caseDraftRepo.listByUser(userId)).map(serializeDraft));
}
export async function saveCaseDraft(userId: string, input: SaveDraftBody, id?: string) {
  const draft = id ? await caseDraftRepo.updateDraft(userId, id, input) : await caseDraftRepo.createDraft(userId, input);
  if (!draft) throw new HttpError("Taslak bulunamadı", 404);
  return serializeDraft(draft);
}
export async function deleteCaseDraft(userId: string, id: string) {
  const deleted = await caseDraftRepo.deleteDraft(userId, id);
  if (!deleted) throw new HttpError("Taslak bulunamadı", 404);
  return { deleted: true };
}

interface CaseLike {
  _id: Types.ObjectId;
  title: string;
  description: string;
  specialties: string[];
  images: { storageKey: string; stage: string }[];
  createdAt: Date;
}

async function serializeCase(caseDoc: CaseLike, author: UserSummary) {
  const images = await Promise.all(
    caseDoc.images.map(async (image) => ({
      stage: image.stage,
      url: await createDownloadUrl(image.storageKey),
    })),
  );

  return {
    id: caseDoc._id.toString(),
    title: caseDoc.title,
    description: caseDoc.description,
    specialties: caseDoc.specialties,
    images,
    author,
    createdAt: caseDoc.createdAt,
  };
}

export async function requestImageUploadUrl(userId: string, contentType: string) {
  const storageKey = buildCaseImageStorageKey(userId, contentType);
  const uploadUrl = await createUploadUrl(storageKey, contentType);
  return { uploadUrl, storageKey };
}

export async function createCase(userId: string, input: CreateCaseBody) {
  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }
  if (user.kycLevel < 1) {
    throw new HttpError("Vaka paylaşmak için kimlik doğrulaması (Level 1) gerekli", 403);
  }

  const created = await createCaseRecord({
    userId: new Types.ObjectId(userId),
    title: input.title,
    description: input.description ?? "",
    specialties: input.specialties ?? [],
    images: input.images,
    patientConsentConfirmed: input.patientConsentConfirmed ?? false,
    consentDocumentKey: input.consentDocumentKey,
    sharingScope: input.sharingScope ?? "colleagues",
  });

  const author = await resolveUserSummary(user);
  return serializeCase(created, author);
}

export async function getFeed(params: { cursor?: string; limit: number }, viewerId: string) {
  const viewer = await findUserById(viewerId);
  const viewerCanSeeProfessional = Boolean(viewer && viewer.kycLevel >= 1 && (CANDIDATE_ROLES as readonly string[]).includes(viewer.role));
  const cursorDate = params.cursor ? new Date(params.cursor) : undefined;
  const { cases, hasMore } = await listCasesPage({ cursor: cursorDate, limit: params.limit, viewerCanSeeProfessional });

  const items = await Promise.all(
    cases.map(async (caseDoc) => {
      const populatedUser = caseDoc.userId as unknown as UserSummarySource;
      const author = await resolveUserSummary(populatedUser);
      return serializeCase(caseDoc, author);
    }),
  );

  const last = cases[cases.length - 1];
  return {
    cases: items,
    nextCursor: hasMore && last ? last.createdAt.toISOString() : null,
  };
}
