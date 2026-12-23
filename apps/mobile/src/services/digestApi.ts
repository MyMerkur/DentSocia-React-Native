import { apiClient } from "./authApi";

export interface WeeklyDigest {
  periodStart: string;
  periodEnd: string;
  caseViews: number;
  previousCaseViews: number;
  profileViews: number;
  newJobs: number;
  topCase: { id: string; title: string; imageUrl: string | null; views: number; saves: number } | null;
  tagProgress: { tag: string; count: number; target: number }[];
  daysSinceLastCase: number | null;
}

export async function getWeeklyDigest(): Promise<WeeklyDigest> {
  const { data } = await apiClient.get<WeeklyDigest>("/api/v1/digest/weekly");
  return data;
}
