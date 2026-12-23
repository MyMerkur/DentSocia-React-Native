import type { MicroCompetencyTag } from "@dentsocia/shared-constants";
import { apiClient } from "./authApi";

export type CaseStage = "before" | "during" | "after";

export interface CaseImageInput {
  storageKey: string;
  stage: CaseStage;
}

export interface CaseImage {
  stage: CaseStage;
  url: string;
  // Yalnızca sahibin taslaklarında döner (düzenlemeye devam etmek için).
  storageKey?: string;
}

export interface CaseAuthor {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface CaseItem {
  id: string;
  title: string;
  description: string;
  specialties: MicroCompetencyTag[];
  images: CaseImage[];
  author: CaseAuthor;
  status: "draft" | "published";
  createdAt: string;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
}

export interface CaseComment {
  id: string;
  body: string;
  createdAt: string;
  author: CaseAuthor;
}

export interface CreateCaseInput {
  title: string;
  description?: string;
  specialties?: MicroCompetencyTag[];
  images: CaseImageInput[];
  status?: "draft" | "published";
}

export interface FeedPage {
  cases: CaseItem[];
  nextCursor: string | null;
}

export async function requestImageUploadUrl(
  contentType: "image/jpeg" | "image/png",
): Promise<{ uploadUrl: string; storageKey: string }> {
  const { data } = await apiClient.post<{ uploadUrl: string; storageKey: string }>("/api/v1/cases/image-upload-url", {
    contentType,
  });
  return data;
}

export async function createCase(input: CreateCaseInput): Promise<CaseItem> {
  const { data } = await apiClient.post<CaseItem>("/api/v1/cases", input);
  return data;
}

export async function getFeed(cursor?: string, authorId?: string): Promise<FeedPage> {
  const params: Record<string, string> = {};
  if (cursor) params.cursor = cursor;
  if (authorId) params.authorId = authorId;
  const { data } = await apiClient.get<FeedPage>("/api/v1/cases", { params });
  return data;
}

export async function getCase(caseId: string): Promise<CaseItem> {
  const { data } = await apiClient.get<CaseItem>(`/api/v1/cases/${caseId}`);
  return data;
}

export async function setCaseLike(caseId: string, liked: boolean): Promise<CaseItem> {
  const { data } = liked
    ? await apiClient.post<CaseItem>(`/api/v1/cases/${caseId}/like`)
    : await apiClient.delete<CaseItem>(`/api/v1/cases/${caseId}/like`);
  return data;
}

export async function setCaseSave(caseId: string, saved: boolean): Promise<CaseItem> {
  const { data } = saved
    ? await apiClient.post<CaseItem>(`/api/v1/cases/${caseId}/save`)
    : await apiClient.delete<CaseItem>(`/api/v1/cases/${caseId}/save`);
  return data;
}

export async function getCaseComments(
  caseId: string,
  cursor?: string,
): Promise<{ comments: CaseComment[]; nextCursor: string | null }> {
  const { data } = await apiClient.get<{ comments: CaseComment[]; nextCursor: string | null }>(
    `/api/v1/cases/${caseId}/comments`,
    { params: cursor ? { cursor } : undefined },
  );
  return data;
}

export async function addCaseComment(caseId: string, body: string): Promise<CaseComment> {
  const { data } = await apiClient.post<CaseComment>(`/api/v1/cases/${caseId}/comments`, { body });
  return data;
}

export async function getSavedCases(cursor?: string): Promise<FeedPage & { total: number }> {
  const { data } = await apiClient.get<FeedPage & { total: number }>("/api/v1/cases/saved", {
    params: cursor ? { cursor } : undefined,
  });
  return data;
}

export async function getMyDrafts(): Promise<{ cases: CaseItem[] }> {
  const { data } = await apiClient.get<{ cases: CaseItem[] }>("/api/v1/cases/drafts");
  return data;
}

export async function updateDraft(caseId: string, input: CreateCaseInput): Promise<CaseItem> {
  const { data } = await apiClient.put<CaseItem>(`/api/v1/cases/${caseId}`, input);
  return data;
}

export async function publishDraft(caseId: string): Promise<CaseItem> {
  const { data } = await apiClient.patch<CaseItem>(`/api/v1/cases/${caseId}/publish`);
  return data;
}

export async function deleteCase(caseId: string): Promise<void> {
  await apiClient.delete(`/api/v1/cases/${caseId}`);
}

export interface CaseDraft {
  title: string;
  description: string;
  specialties: MicroCompetencyTag[];
}

export async function generateCaseDraft(input: {
  storageKeys: string[];
  captionText?: string;
}): Promise<CaseDraft> {
  const { data } = await apiClient.post<CaseDraft>("/api/v1/cases/ai-draft", input);
  return data;
}
