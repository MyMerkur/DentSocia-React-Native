import { Types } from "mongoose";
import { CaseModel, type CaseStage, type CaseStatus } from "../models/Case";

interface CreateCaseInput {
  userId: Types.ObjectId;
  title: string;
  description: string;
  specialties: string[];
  images: { storageKey: string; stage: CaseStage }[];
  status?: CaseStatus;
}

export async function createCase(data: CreateCaseInput) {
  return CaseModel.create(data);
}

export async function listRecentCasesByUsers(userIds: Types.ObjectId[], limit: number) {
  return CaseModel.find({ userId: { $in: userIds }, status: { $ne: "draft" } })
    .sort({ createdAt: -1 })
    .limit(limit);
}

const AUTHOR_FIELDS = "email showcase.displayName showcase.avatarKey";

export async function listCasesPage(params: { cursor?: Date; limit: number; authorId?: Types.ObjectId }) {
  const query: Record<string, unknown> = { status: { $ne: "draft" } };
  if (params.cursor) query.createdAt = { $lt: params.cursor };
  if (params.authorId) query.userId = params.authorId;
  const cases = await CaseModel.find(query)
    .sort({ createdAt: -1 })
    .limit(params.limit + 1)
    .populate("userId", AUTHOR_FIELDS);

  const hasMore = cases.length > params.limit;
  return { cases: hasMore ? cases.slice(0, params.limit) : cases, hasMore };
}

export async function findCaseById(id: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  return CaseModel.findById(id).populate("userId", AUTHOR_FIELDS);
}

export async function findCasesByIds(ids: Types.ObjectId[]) {
  return CaseModel.find({ _id: { $in: ids }, status: { $ne: "draft" } }).populate("userId", AUTHOR_FIELDS);
}

export async function listDraftsByUser(userId: Types.ObjectId) {
  return CaseModel.find({ userId, status: "draft" })
    .sort({ updatedAt: -1 })
    .limit(50)
    .populate("userId", AUTHOR_FIELDS);
}

export async function countByUser(userId: Types.ObjectId) {
  return CaseModel.countDocuments({ userId, status: { $ne: "draft" } });
}

export async function publishCase(id: string) {
  return CaseModel.findByIdAndUpdate(id, { status: "published" }, { new: true }).populate(
    "userId",
    AUTHOR_FIELDS,
  );
}

export async function deleteCase(id: string) {
  return CaseModel.findByIdAndDelete(id);
}

export async function updateDraft(
  id: string,
  data: { title: string; description: string; specialties: string[]; images: { storageKey: string; stage: CaseStage }[] },
) {
  return CaseModel.findByIdAndUpdate(id, data, { new: true }).populate("userId", AUTHOR_FIELDS);
}
