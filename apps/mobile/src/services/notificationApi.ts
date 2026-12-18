import { apiClient } from "./authApi";

export interface NotificationPreferences {
  applications: boolean;
  messages: boolean;
  matches: boolean;
  references: boolean;
  verification: boolean;
  community: boolean;
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const { data } = await apiClient.get<NotificationPreferences>("/api/v1/users/me/notification-preferences");
  return data;
}

export async function updateNotificationPreferences(patch: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
  const { data } = await apiClient.patch<NotificationPreferences>("/api/v1/users/me/notification-preferences", patch);
  return data;
}

export type NotificationType = "kyc_status" | "new_application" | "application_status";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export async function getNotifications(): Promise<NotificationItem[]> {
  const { data } = await apiClient.get<{ notifications: NotificationItem[] }>("/api/v1/notifications");
  return data.notifications;
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiClient.patch(`/api/v1/notifications/${id}/read`);
}

export async function getUnreadCount(): Promise<number> {
  const { data } = await apiClient.get<{ count: number }>("/api/v1/notifications/unread-count");
  return data.count;
}
