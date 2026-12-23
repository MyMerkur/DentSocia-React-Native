import { apiClient } from "./authApi";
import type { ApplicationStatus } from "./jobApi";

export interface ApplicantSummary {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface ClinicOverview {
  openJobCount: number;
  pendingApplications: number;
  unreadMessages: number;
  daysUntilNearestClose: number | null;
  oldestPendingDays: number | null;
  week: { applications: number; accepted: number };
  seekerCount: number;
  expiringJobs: { id: string; title: string; daysLeft: number }[];
  recentApplicants: { id: string; jobTitle: string; createdAt: string; applicant: ApplicantSummary }[];
}

export interface ClinicApplicant {
  id: string;
  jobId: string;
  jobTitle: string;
  message: string;
  status: ApplicationStatus;
  createdAt: string;
  applicant: ApplicantSummary;
  city: string;
  kycVerified: boolean;
  experienceYears: number | null;
  desiredPositions: string[];
}

export async function getClinicOverview(): Promise<ClinicOverview> {
  const { data } = await apiClient.get<ClinicOverview>("/api/v1/clinic/overview");
  return data;
}

export async function getClinicApplicants(status?: ApplicationStatus): Promise<ClinicApplicant[]> {
  const { data } = await apiClient.get<{ applicants: ClinicApplicant[] }>("/api/v1/clinic/applicants", {
    params: status ? { status } : undefined,
  });
  return data.applicants;
}

export interface ClinicSeeker {
  applicant: ApplicantSummary;
  city: string;
  experienceYears: number | null;
  seekCities: string[];
  seekWorkTypes: string[];
  availableFrom: string;
  seekNote: string;
  kycVerified: boolean;
}

export async function getClinicSeekers(city?: string): Promise<ClinicSeeker[]> {
  const { data } = await apiClient.get<{ seekers: ClinicSeeker[] }>("/api/v1/clinic/seekers", { params: city ? { city } : undefined });
  return data.seekers;
}
