import { Types } from "mongoose";
import { CaseLikeModel, CaseSaveModel } from "../models/CaseReaction";
import { CaseCommentModel } from "../models/CaseComment";

// true = yeni beğeni (tekrar beğeni bildirim üretmesin).
export async function addLike(caseId: Types.ObjectId, userId: Types.ObjectId): Promise<boolean> {
  const result = await CaseLikeModel.updateOne({ caseId, userId }, { $setOnInsert: { caseId, userId } }, { upsert: true });
  return result.upsertedCount > 0;
}

export async function removeLike(caseId: Types.ObjectId, userId: Types.ObjectId) {
  await CaseLikeModel.deleteOne({ caseId, userId });
}

export async function addSave(caseId: Types.ObjectId, userId: Types.ObjectId) {
  await CaseSaveModel.updateOne({ caseId, userId }, { $setOnInsert: { caseId, userId } }, { upsert: true });
}

export async function removeSave(caseId: Types.ObjectId, userId: Types.ObjectId) {
  await CaseSaveModel.deleteOne({ caseId, userId });
}

export async function createComment(data: { caseId: Types.ObjectId; userId: Types.ObjectId; body: string }) {
  return CaseCommentModel.create(data);
}

export async function listCommentsPage(params: { caseId: Types.ObjectId; cursor?: Date; limit: number }) {
  const query = params.cursor
    ? { caseId: params.caseId, createdAt: { $lt: params.cursor } }
    : { caseId: params.caseId };
  const comments = await CaseCommentModel.find(query)
    .sort({ createdAt: -1 })
    .limit(params.limit + 1)
    .populate("userId", "email showcase.displayName showcase.avatarKey");
  const hasMore = comments.length > params.limit;
  return { comments: hasMore ? comments.slice(0, params.limit) : comments, hasMore };
}

async function countByCase(model: typeof CaseLikeModel | typeof CaseCommentModel, caseIds: Types.ObjectId[]) {
  const rows = await model.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { caseId: { $in: caseIds } } },
    { $group: { _id: "$caseId", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [row._id.toString(), row.count]));
}

export async function getCaseStats(caseIds: Types.ObjectId[], viewerId: Types.ObjectId) {
  const [likeCounts, commentCounts, liked, saved] = await Promise.all([
    countByCase(CaseLikeModel, caseIds),
    countByCase(CaseCommentModel, caseIds),
    CaseLikeModel.find({ caseId: { $in: caseIds }, userId: viewerId }, "caseId"),
    CaseSaveModel.find({ caseId: { $in: caseIds }, userId: viewerId }, "caseId"),
  ]);
  return {
    likeCounts,
    commentCounts,
    likedIds: new Set(liked.map((row) => row.caseId.toString())),
    savedIds: new Set(saved.map((row) => row.caseId.toString())),
  };
}

export async function listSavedPage(params: { userId: Types.ObjectId; cursor?: Date; limit: number }) {
  const query = params.cursor
    ? { userId: params.userId, createdAt: { $lt: params.cursor } }
    : { userId: params.userId };
  const rows = await CaseSaveModel.find(query)
    .sort({ createdAt: -1 })
    .limit(params.limit + 1);
  const hasMore = rows.length > params.limit;
  return { rows: hasMore ? rows.slice(0, params.limit) : rows, hasMore };
}

export async function countSavedByUser(userId: Types.ObjectId) {
  return CaseSaveModel.countDocuments({ userId });
}
