import { apiClient } from './authApi';

export interface EmploymentReviewItem {
  id: string;
  jobId: string;
  jobTitle: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string;
  createdAt: string;
}

export async function getMyEmploymentReviews(): Promise<EmploymentReviewItem[]> {
  const {data} = await apiClient.get<{reviews: EmploymentReviewItem[]}>('/api/v1/employment-reviews/mine');
  return data.reviews;
}
export async function submitEmploymentReview(jobId: string, rating: number, comment: string): Promise<EmploymentReviewItem> {
  const {data} = await apiClient.post<EmploymentReviewItem>(`/api/v1/jobs/${jobId}/employment-review`, {rating, comment});
  return data;
}
