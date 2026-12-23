import { Types } from "mongoose";
import { z } from "zod";
import {
  createCase as createCaseRecord,
  listCasesPage,
  findCaseById,
  findCasesByIds,
  listDraftsByUser,
  publishCase as publishCaseRecord,
  updateDraft as updateDraftRecord,
  deleteCase as deleteCaseRecord,
} from "../repositories/case.repository";
import {
  addLike,
  removeLike,
  addSave,
  removeSave,
  createComment,
  listCommentsPage,
  getCaseStats,
  listSavedPage,
  countSavedByUser,
} from "../repositories/caseReaction.repository";
import { findUserById } from "../repositories/user.repository";
import { buildCaseImageStorageKey, createDownloadUrl, createUploadUrl } from "../config/storage";
import { notifyCaseSocial } from "./notification.service";
import { recordView } from "./digest.service";
import { HttpError } from "../utils/httpError";
import { resolveUserSummary, type UserSummary, type UserSummarySource } from "../utils/userSummary";
import type { createCaseSchema } from "../validators/case.validator";

type CreateCaseBody = z.infer<typeof createCaseSchema>;

interface CaseLike {
  _id: Types.ObjectId;
  title: string;
  description: string;
  specialties: string[];
  images: { storageKey: string; stage: string }[];
  status?: string | null;
  createdAt: Date;
}

interface CaseStats {
  likeCounts: Map<string, number>;
  commentCounts: Map<string, number>;
  likedIds: Set<string>;
  savedIds: Set<string>;
}

async function serializeCase(caseDoc: CaseLike, author: UserSummary, stats: CaseStats, includeKeys = false) {
  const images = await Promise.all(
    caseDoc.images.map(async (image) => ({
      stage: image.stage,
      url: await createDownloadUrl(image.storageKey),
      // Yalnızca sahibin taslağında: düzenlemeye devam ederken mevcut görseli yeniden göndermek için.
      ...(includeKeys ? { storageKey: image.storageKey } : {}),
    })),
  );
  const id = caseDoc._id.toString();

  return {
    id,
    title: caseDoc.title,
    description: caseDoc.description,
    specialties: caseDoc.specialties,
    images,
    author,
    status: caseDoc.status ?? "published",
    createdAt: caseDoc.createdAt,
    likeCount: stats.likeCounts.get(id) ?? 0,
    commentCount: stats.commentCounts.get(id) ?? 0,
    likedByMe: stats.likedIds.has(id),
    savedByMe: stats.savedIds.has(id),
  };
}

// Populate edilmiş vaka listesini (yazar bilgisiyle) beğeni/yorum/kayıt istatistikleriyle serileştirir.
async function serializeMany(cases: (CaseLike & { userId: unknown })[], viewerId: string, includeKeys = false) {
  const stats = await getCaseStats(
    cases.map((caseDoc) => caseDoc._id),
    new Types.ObjectId(viewerId),
  );
  return Promise.all(
    cases.map(async (caseDoc) => {
      const author = await resolveUserSummary(caseDoc.userId as unknown as UserSummarySource);
      return serializeCase(caseDoc, author, stats, includeKeys);
    }),
  );
}

export async function requestImageUploadUrl(userId: string, contentType: string) {
  const storageKey = buildCaseImageStorageKey(userId, contentType);
  const uploadUrl = await createUploadUrl(storageKey, contentType);
  return { uploadUrl, storageKey };
}

// Figma O6: vakalar yalnızca doğrulanmış (KYC Level ≥ 1) meslektaşlara açık — hasta görselleri kamuya kapalı.
async function assertVerifiedViewer(viewerId: string) {
  const viewer = await findUserById(viewerId);
  if (!viewer || viewer.kycLevel < 1) {
    throw new HttpError("Vakaları görmek için kimlik doğrulaması gerekli", 403);
  }
}

async function assertKycForPublishing(userId: string) {
  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }
  if (user.kycLevel < 1) {
    throw new HttpError("Vaka paylaşmak için kimlik doğrulaması (Level 1) gerekli", 403);
  }
  return user;
}

export async function createCase(userId: string, input: CreateCaseBody) {
  const isDraft = input.status === "draft";
  // Taslak kaydetmek için KYC gerekmez; yayınlamak gerekir.
  const user = isDraft ? await findUserById(userId) : await assertKycForPublishing(userId);
  if (!user) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }

  const created = await createCaseRecord({
    userId: new Types.ObjectId(userId),
    title: input.title,
    description: input.description ?? "",
    specialties: input.specialties ?? [],
    images: input.images,
    status: isDraft ? "draft" : "published",
  });

  const author = await resolveUserSummary(user);
  const stats = await getCaseStats([created._id], new Types.ObjectId(userId));
  return serializeCase(created, author, stats);
}

export async function getFeed(viewerId: string, params: { cursor?: string; limit: number; authorId?: string }) {
  await assertVerifiedViewer(viewerId);
  const cursorDate = params.cursor ? new Date(params.cursor) : undefined;
  const { cases, hasMore } = await listCasesPage({
    cursor: cursorDate,
    limit: params.limit,
    authorId: params.authorId ? new Types.ObjectId(params.authorId) : undefined,
  });

  const items = await serializeMany(cases, viewerId);
  const last = cases[cases.length - 1];
  return {
    cases: items,
    nextCursor: hasMore && last ? last.createdAt.toISOString() : null,
  };
}

export async function getCase(viewerId: string, caseId: string) {
  await assertVerifiedViewer(viewerId);
  const found = await findCaseById(caseId);
  if (!found) {
    throw new HttpError("Vaka bulunamadı", 404);
  }
  const ownerId = (found.userId as unknown as UserSummarySource)._id.toString();
  // Taslaklar yalnızca sahibine görünür.
  if (found.status === "draft" && ownerId !== viewerId) {
    throw new HttpError("Vaka bulunamadı", 404);
  }
  await recordView("case", caseId, ownerId, viewerId);
  const [item] = await serializeMany([found], viewerId);
  return item!;
}

export async function listMyDrafts(userId: string) {
  const drafts = await listDraftsByUser(new Types.ObjectId(userId));
  return { cases: await serializeMany(drafts, userId, true) };
}

export async function publishDraft(userId: string, caseId: string) {
  const found = await findCaseById(caseId);
  const ownerId = found ? (found.userId as unknown as UserSummarySource)._id.toString() : null;
  if (!found || ownerId !== userId) {
    throw new HttpError("Vaka bulunamadı", 404);
  }
  if (found.status !== "draft") {
    throw new HttpError("Vaka zaten yayında", 409);
  }
  if (found.title.length < 3 || found.images.length < 1) {
    throw new HttpError("Yayınlamak için en az 3 karakterlik başlık ve 1 görsel gerekli", 400);
  }
  await assertKycForPublishing(userId);

  const published = await publishCaseRecord(caseId);
  const [item] = await serializeMany([published!], userId);
  return item!;
}

export async function updateDraft(userId: string, caseId: string, input: CreateCaseBody) {
  const found = await findCaseById(caseId);
  const ownerId = found ? (found.userId as unknown as UserSummarySource)._id.toString() : null;
  if (!found || ownerId !== userId) {
    throw new HttpError("Vaka bulunamadı", 404);
  }
  if (found.status !== "draft") {
    throw new HttpError("Yayındaki vaka düzenlenemez", 409);
  }
  const updated = await updateDraftRecord(caseId, {
    title: input.title,
    description: input.description ?? "",
    specialties: input.specialties ?? [],
    images: input.images,
  });
  const [item] = await serializeMany([updated!], userId, true);
  return item!;
}

export async function deleteMyCase(userId: string, caseId: string) {
  const found = await findCaseById(caseId);
  const ownerId = found ? (found.userId as unknown as UserSummarySource)._id.toString() : null;
  if (!found || ownerId !== userId) {
    throw new HttpError("Vaka bulunamadı", 404);
  }
  await deleteCaseRecord(caseId);
}

async function assertViewableCase(viewerId: string, caseId: string) {
  await assertVerifiedViewer(viewerId);
  const found = await findCaseById(caseId);
  if (!found || found.status === "draft") {
    throw new HttpError("Vaka bulunamadı", 404);
  }
  return found;
}

async function notifyAuthor(found: CaseLike & { userId: unknown; title: string }, actorId: string, kind: "like" | "comment", shouldNotify: boolean) {
  const authorId = (found.userId as unknown as UserSummarySource)._id.toString();
  if (!shouldNotify || authorId === actorId) return;
  try {
    const actor = await findUserById(actorId);
    const name = actor ? (await resolveUserSummary(actor as unknown as UserSummarySource)).displayName : "Bir kullanıcı";
    await notifyCaseSocial(authorId, name, found.title, kind);
  } catch {
    // bildirim hatası beğeni/yorumu bozmamalı
  }
}

export async function setLike(userId: string, caseId: string, liked: boolean) {
  const found = await assertViewableCase(userId, caseId);
  const viewer = new Types.ObjectId(userId);
  if (liked) {
    const isNew = await addLike(found._id, viewer);
    await notifyAuthor(found, userId, "like", isNew);
  } else await removeLike(found._id, viewer);
  const [item] = await serializeMany([found], userId);
  return item!;
}

export async function setSave(userId: string, caseId: string, saved: boolean) {
  const found = await assertViewableCase(userId, caseId);
  const viewer = new Types.ObjectId(userId);
  if (saved) await addSave(found._id, viewer);
  else await removeSave(found._id, viewer);
  const [item] = await serializeMany([found], userId);
  return item!;
}

export async function addComment(userId: string, caseId: string, body: string) {
  const found = await assertViewableCase(userId, caseId);
  const created = await createComment({ caseId: found._id, userId: new Types.ObjectId(userId), body });
  await notifyAuthor(found, userId, "comment", true);
  const user = await findUserById(userId);
  const author = await resolveUserSummary(user as unknown as UserSummarySource);
  return { id: created._id.toString(), body: created.body, createdAt: created.createdAt, author };
}

export async function getComments(viewerId: string, caseId: string, params: { cursor?: string; limit: number }) {
  const found = await assertViewableCase(viewerId, caseId);
  const { comments, hasMore } = await listCommentsPage({
    caseId: found._id,
    cursor: params.cursor ? new Date(params.cursor) : undefined,
    limit: params.limit,
  });
  const items = await Promise.all(
    comments.map(async (comment) => ({
      id: comment._id.toString(),
      body: comment.body,
      createdAt: comment.createdAt,
      author: await resolveUserSummary(comment.userId as unknown as UserSummarySource),
    })),
  );
  const last = comments[comments.length - 1];
  return { comments: items, nextCursor: hasMore && last ? last.createdAt.toISOString() : null };
}

export async function getSavedCases(userId: string, params: { cursor?: string; limit: number }) {
  await assertVerifiedViewer(userId);
  const viewer = new Types.ObjectId(userId);
  const { rows, hasMore } = await listSavedPage({
    userId: viewer,
    cursor: params.cursor ? new Date(params.cursor) : undefined,
    limit: params.limit,
  });
  const found = await findCasesByIds(rows.map((row) => row.caseId));
  const byId = new Map(found.map((caseDoc) => [caseDoc._id.toString(), caseDoc]));
  // Kaydetme sırasını koru; sonradan silinen/taslağa dönen vakalar atlanır.
  const ordered = rows.map((row) => byId.get(row.caseId.toString())).filter((item) => item !== undefined);
  const items = await serializeMany(ordered, userId);
  const last = rows[rows.length - 1];
  return {
    cases: items,
    total: await countSavedByUser(viewer),
    nextCursor: hasMore && last ? last.createdAt.toISOString() : null,
  };
}
