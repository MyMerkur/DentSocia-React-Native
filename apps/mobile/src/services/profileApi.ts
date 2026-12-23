import type { MicroCompetencyTag } from "@dentsocia/shared-constants";
import { apiClient } from "./authApi";

export interface EducationEntry {
  institution: string;
  program: string;
  graduationYear: number | null;
}

export interface ExperienceEntry {
  title: string;
  workplace: string;
  startYear: number;
  endYear: number | null;
}

export interface ShowcaseProfile {
  displayName: string;
  title: string;
  bio: string;
  avatarUrl: string | null;
  workplace: string;
  city: string;
  specialties: MicroCompetencyTag[];
  isVerifiedOrg: boolean;
  affiliatedOrg: { id: string; displayName: string } | null;
}

export interface CareerProfile {
  openToWork: boolean;
  hiddenSearch: boolean;
  desiredPositions: MicroCompetencyTag[];
  experienceYears: number | null;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  seekCities: string[];
  seekWorkTypes: string[];
  availableFrom: string;
  seekNote: string;
  showCases: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  role: string;
  kycLevel: number;
  isAdmin: boolean;
  showcase: ShowcaseProfile;
  career: CareerProfile;
}

export interface ShowcaseUpdateInput {
  displayName?: string;
  title?: string;
  bio?: string;
  avatarKey?: string;
  workplace?: string;
  city?: string;
  specialties?: MicroCompetencyTag[];
}

export interface CareerUpdateInput {
  openToWork?: boolean;
  hiddenSearch?: boolean;
  desiredPositions?: MicroCompetencyTag[];
  experienceYears?: number;
  experience?: ExperienceEntry[];
  education?: EducationEntry[];
  seekCities?: string[];
  seekWorkTypes?: string[];
  availableFrom?: string;
  seekNote?: string;
  showCases?: boolean;
}

export async function getMe(): Promise<UserProfile> {
  const { data } = await apiClient.get<UserProfile>("/api/v1/users/me");
  return data;
}

export async function updateShowcase(patch: ShowcaseUpdateInput): Promise<UserProfile> {
  const { data } = await apiClient.patch<UserProfile>("/api/v1/users/me/showcase", patch);
  return data;
}

export async function updateCareer(patch: CareerUpdateInput): Promise<UserProfile> {
  const { data } = await apiClient.patch<UserProfile>("/api/v1/users/me/career", patch);
  return data;
}

export async function requestAvatarUploadUrl(
  contentType: "image/jpeg" | "image/png",
): Promise<{ uploadUrl: string; storageKey: string }> {
  const { data } = await apiClient.post<{ uploadUrl: string; storageKey: string }>(
    "/api/v1/users/me/avatar-upload-url",
    { contentType },
  );
  return data;
}

export async function deleteAccount(): Promise<void> {
  await apiClient.delete("/api/v1/users/me");
}


export type NotificationPrefKey =
  | "messages"
  | "applications"
  | "savedSearches"
  | "social"
  | "weeklyDigest"
  | "caseReminder"
  | "announcements";
export type NotificationPrefs = Record<NotificationPrefKey, boolean>;

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const { data } = await apiClient.get<NotificationPrefs>("/api/v1/users/me/notification-preferences");
  return data;
}

export async function updateNotificationPrefs(patch: Partial<NotificationPrefs>): Promise<NotificationPrefs> {
  const { data } = await apiClient.patch<NotificationPrefs>("/api/v1/users/me/notification-preferences", patch);
  return data;
}
