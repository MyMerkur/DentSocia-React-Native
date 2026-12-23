import { apiClient } from "./authApi";

export type ThreadCategory = "job" | "case" | "general";
export type ThreadContextType = "job" | "case" | "org";

export interface ThreadParticipant {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface ThreadSummary {
  id: string;
  category: ThreadCategory;
  participant: ThreadParticipant;
  context?: { type: ThreadContextType; id: string; label: string | null } | null;
  lastMessageAt: string;
  lastMessagePreview: string;
  unreadCount: number;
}

export interface ThreadsPage {
  threads: ThreadSummary[];
  nextCursor: string | null;
}

export type InterviewFormat = "in_person" | "online" | "phone";
export type InterviewStatus = "pending" | "accepted" | "reschedule_requested";

export interface InterviewInvite {
  inviterId: string;
  contextType: string | null;
  contextId: string | null;
  scheduledAt: string;
  timeZone: string;
  location: string;
  format: InterviewFormat;
  status: InterviewStatus;
  alternativeAt: string | null;
  respondedAt: string | null;
}

// Yalnızca istemcide: sunucunun kanıtlayamadığı "teslim edildi" gibi durumlar YOK.
export type LocalMessageStatus = "sending" | "sent" | "failed";

export interface MessageItem {
  id: string;
  threadId: string;
  senderId: string;
  clientMessageId?: string | null;
  type?: "text" | "interview_invite";
  body: string;
  read: boolean;
  createdAt: string;
  invite?: InterviewInvite | null;
  // Gönderilmekte olan / başarısız yerel mesajlar için.
  status?: LocalMessageStatus;
}

export interface MessagesPage {
  messages: MessageItem[];
  nextCursor: string | null;
}

export async function startThread(
  targetUserId: string,
  context?: { type: ThreadContextType; id?: string },
): Promise<ThreadSummary> {
  const { data } = await apiClient.post<ThreadSummary>("/api/v1/inbox/threads", {
    targetUserId,
    contextType: context?.type,
    contextId: context?.id,
  });
  return data;
}

export async function getThread(threadId: string): Promise<ThreadSummary> {
  const { data } = await apiClient.get<ThreadSummary>(`/api/v1/inbox/threads/${threadId}`);
  return data;
}

export async function listThreads(cursor?: string): Promise<ThreadsPage> {
  const { data } = await apiClient.get<ThreadsPage>("/api/v1/inbox/threads", { params: { cursor } });
  return data;
}

export async function listMessages(threadId: string, cursor?: string): Promise<MessagesPage> {
  const { data } = await apiClient.get<MessagesPage>(`/api/v1/inbox/threads/${threadId}/messages`, {
    params: { cursor },
  });
  return data;
}

// clientMessageId: aynı istek tekrarlansa bile sunucuda tek kayıt oluşur.
export async function sendMessage(threadId: string, body: string, clientMessageId?: string): Promise<MessageItem> {
  const { data } = await apiClient.post<MessageItem>(`/api/v1/inbox/threads/${threadId}/messages`, { body, clientMessageId });
  return data;
}

export async function markThreadRead(threadId: string): Promise<{ updated: number; unreadThreads: number }> {
  const { data } = await apiClient.post<{ updated: number; unreadThreads: number }>(`/api/v1/inbox/threads/${threadId}/read`);
  return data;
}

export async function getUnreadThreadCount(): Promise<number> {
  const { data } = await apiClient.get<{ count: number }>("/api/v1/inbox/unread-count");
  return data.count;
}

export interface SendInviteInput {
  scheduledAt: string;
  timeZone: string;
  location: string;
  format: InterviewFormat;
  clientMessageId?: string;
}

export async function sendInterviewInvite(threadId: string, input: SendInviteInput): Promise<MessageItem> {
  const { data } = await apiClient.post<MessageItem>(`/api/v1/inbox/threads/${threadId}/interview-invites`, input);
  return data;
}

export async function respondToInterviewInvite(
  messageId: string,
  input: { action: "accept" } | { action: "propose_alternative"; alternativeAt: string },
): Promise<MessageItem> {
  const { data } = await apiClient.post<MessageItem>(`/api/v1/inbox/messages/${messageId}/interview-response`, input);
  return data;
}
