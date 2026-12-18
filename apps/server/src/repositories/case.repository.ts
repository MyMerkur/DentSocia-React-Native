import type { Types } from "mongoose";
import { CaseModel, type CaseStage } from "../models/Case";

interface CreateCaseInput {
  userId: Types.ObjectId;
  title: string;
  description: string;
  specialties: string[];
  images: { storageKey: string; stage: CaseStage }[];
  patientConsentConfirmed?: boolean;
  consentDocumentKey?: string;
  sharingScope?: "colleagues" | "public";
}

export async function createCase(data: CreateCaseInput) {
  return CaseModel.create(data);
}

export async function listRecentCasesByUsers(userIds: Types.ObjectId[], limit: number) {
  return CaseModel.find({ userId: { $in: userIds } })
    .sort({ createdAt: -1 })
    .limit(limit);
}

export async function listCasesPage(params: { cursor?: Date; limit: number; viewerCanSeeProfessional: boolean }) {
  const query: Record<string, unknown> = {};
  if (params.cursor) query.createdAt = { $lt: params.cursor };
  if (!params.viewerCanSeeProfessional) query.sharingScope = "public";
  const cases = await CaseModel.find(query)
    .sort({ createdAt: -1 })
    .limit(params.limit + 1)
    .populate("userId", "email showcase.displayName showcase.avatarKey");

  const hasMore = cases.length > params.limit;
  return { cases: hasMore ? cases.slice(0, params.limit) : cases, hasMore };
}
