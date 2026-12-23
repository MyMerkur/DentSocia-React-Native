import { apiClient } from "./authApi";

export type EmploymentMilestone = "first_day" | "month_1" | "month_3";
export type EmploymentExperience = "better" | "as_expected" | "harder";
export type EmploymentReviewStatus = "pending" | "published" | "rejected";

export interface EmploymentReviewItem {
  id: string;
  applicationId: string;
  orgId: string;
  orgName: string;
  milestone: EmploymentMilestone;
  experience: EmploymentExperience;
  comment: string;
  anonymous: boolean;
  status: EmploymentReviewStatus;
  createdAt: string;
}

export interface EmploymentReviewInput {
  applicationId: string;
  milestone: EmploymentMilestone;
  experience: EmploymentExperience;
  comment: string;
  anonymous: boolean;
}

export async function getMyEmploymentReviews(): Promise<EmploymentReviewItem[]> {
  const { data } = await apiClient.get<{ reviews: EmploymentReviewItem[] }>("/api/v1/employment-reviews/mine");
  return data.reviews;
}

export async function createEmploymentReview(input: EmploymentReviewInput): Promise<EmploymentReviewItem> {
  const { data } = await apiClient.post<EmploymentReviewItem>("/api/v1/employment-reviews", input);
  return data;
}

export async function updateEmploymentReview(
  id: string,
  patch: Partial<Pick<EmploymentReviewInput, "experience" | "comment" | "anonymous">>,
): Promise<EmploymentReviewItem> {
  const { data } = await apiClient.patch<EmploymentReviewItem>(`/api/v1/employment-reviews/${id}`, patch);
  return data;
}

export async function deleteEmploymentReview(id: string): Promise<void> {
  await apiClient.delete(`/api/v1/employment-reviews/${id}`);
}

export async function getPendingEmploymentReviews(): Promise<EmploymentReviewItem[]> {
  const { data } = await apiClient.get<{ reviews: EmploymentReviewItem[] }>("/api/v1/employment-reviews/pending");
  return data.reviews;
}

export async function moderateEmploymentReview(id: string, decision: "published" | "rejected"): Promise<void> {
  await apiClient.post(`/api/v1/employment-reviews/${id}/moderate`, { decision });
}
