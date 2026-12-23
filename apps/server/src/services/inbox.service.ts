import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { findUserById } from "../repositories/user.repository";
import { findJobById } from "../repositories/job.repository";
import { findCaseById } from "../repositories/case.repository";
import { findOrCreateThread, findThreadById, listThreadsByUser, touchThread } from "../repositories/thread.repository";
import {
  createMessage,
  findByClientMessageId,
  findMessageById,
  listMessagesByThread,
  markThreadMessagesRead,
  countUnreadThreads,
  countUnreadInThread,
  respondToInvite,
} from "../repositories/message.repository";
import { resolveUserSummary, type UserSummarySource } from "../utils/userSummary";
import { notifyNewMessage, notifyInterviewInviteMessage, notifyInterviewResponse } from "./notification.service";
import { getIO, userRoom } from "../sockets";
import { HttpError } from "../utils/httpError";
import { buildCursor, parseCursor } from "../validators/inbox.validator";
import type { ThreadCategory, ThreadContextType } from "../models/Thread";
import type { InterviewFormat } from "../models/Message";

const THREADS_PAGE_SIZE = 20;
const MESSAGES_PAGE_SIZE = 30;
const DEFAULT_TIME_ZONE = "Europe/Istanbul";

function categoryFromContext(contextType?: ThreadContextType): ThreadCategory {
  if (contextType === "job") return "job";
  if (contextType === "case") return "case";
  return "general";
}

const idOf = (value: unknown): string => (value as { toString(): string }).toString();

function otherParticipant(participantIds: unknown[], userId: string): string {
  const other = participantIds.map(idOf).find((id) => id !== userId);
  if (!other) {
    throw new HttpError("Sohbet katılımcısı bulunamadı", 404);
  }
  return other;
}

interface MessageDoc {
  _id: unknown;
  threadId: unknown;
  senderId: unknown;
  clientMessageId?: string | null;
  type?: string | null;
  body: string;
  read: boolean;
  createdAt: Date;
  invite?: {
    inviterId: unknown;
    contextType?: string | null;
    contextId?: unknown;
    scheduledAt: Date;
    timeZone?: string | null;
    location?: string | null;
    format: string;
    status: string;
    alternativeAt?: Date | null;
    respondedAt?: Date | null;
  } | null;
}

export function serializeMessage(message: MessageDoc) {
  const invite = message.invite;
  return {
    id: idOf(message._id),
    threadId: idOf(message.threadId),
    senderId: idOf(message.senderId),
    clientMessageId: message.clientMessageId ?? null,
    type: (message.type ?? "text") as "text" | "interview_invite",
    body: message.body,
    read: message.read,
    createdAt: message.createdAt,
    invite: invite
      ? {
          inviterId: idOf(invite.inviterId),
          contextType: invite.contextType ?? null,
          contextId: invite.contextId ? idOf(invite.contextId) : null,
          scheduledAt: invite.scheduledAt,
          timeZone: invite.timeZone || DEFAULT_TIME_ZONE,
          location: invite.location ?? "",
          format: invite.format as InterviewFormat,
          status: invite.status as "pending" | "accepted" | "reschedule_requested",
          alternativeAt: invite.alternativeAt ?? null,
          respondedAt: invite.respondedAt ?? null,
        }
      : null,
  };
}

type ThreadDoc = {
  _id: unknown;
  category: ThreadCategory;
  lastMessageAt: Date;
  lastMessagePreview: string;
  participantIds: unknown[];
  contextType?: string | null;
  contextId?: unknown;
};

async function resolveContextLabel(thread: ThreadDoc): Promise<string | null> {
  if (!thread.contextId) return null;
  const id = idOf(thread.contextId);
  if (thread.contextType === "job") return (await findJobById(id))?.title ?? null;
  if (thread.contextType === "case") return (await findCaseById(id))?.title ?? null;
  return null;
}

async function serializeThread(thread: ThreadDoc, userId: string) {
  const threadId = idOf(thread._id);
  const otherUserId = otherParticipant(thread.participantIds, userId);
  const otherUser = await findUserById(otherUserId);
  const participant = otherUser
    ? await resolveUserSummary(otherUser as unknown as UserSummarySource)
    : { id: otherUserId, displayName: "Bilinmeyen kullanıcı", avatarUrl: null };
  const unreadCount = await countUnreadInThread(threadId, userId);

  return {
    id: threadId,
    category: thread.category,
    participant,
    context: thread.contextType && thread.contextId ? { type: thread.contextType as ThreadContextType, id: idOf(thread.contextId), label: await resolveContextLabel(thread) } : null,
    lastMessageAt: thread.lastMessageAt,
    lastMessagePreview: thread.lastMessagePreview,
    unreadCount,
  };
}

// Bağlam gerçekten var olmalı ve konuşan iki kişiden biriyle ilgili olmalı (başkasının ilanı/vakası üzerinden sahte bağlam yok).
async function validateContext(userId: string, targetUserId: string, context: { type: ThreadContextType; id: string }) {
  const participants = [userId, targetUserId];
  if (context.type === "job") {
    const job = await findJobById(context.id).catch(() => null);
    if (!job) throw new HttpError("İlan bulunamadı", 400);
    if (!participants.includes(idOf(job.employerId))) throw new HttpError("Bu ilan bu sohbetle ilgili değil", 400);
  } else if (context.type === "case") {
    const found = await findCaseById(context.id);
    if (!found) throw new HttpError("Vaka bulunamadı", 400);
    const authorId = idOf((found.userId as unknown as { _id?: unknown })._id ?? found.userId);
    if (!participants.includes(authorId)) throw new HttpError("Bu vaka bu sohbetle ilgili değil", 400);
  } else if (!participants.includes(context.id)) {
    throw new HttpError("Geçersiz kurum bağlamı", 400);
  }
}

export async function startOrGetThread(
  userId: string,
  targetUserId: string,
  context?: { type: ThreadContextType; id?: string },
) {
  if (targetUserId === userId) {
    throw new HttpError("Kendinize mesaj gönderemezsiniz", 400);
  }

  const target = await findUserById(targetUserId);
  if (!target) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }

  if (context) {
    if (!context.id) throw new HttpError("Bağlam kimliği gerekli", 400);
    await validateContext(userId, targetUserId, { type: context.type, id: context.id });
  }

  const thread = await findOrCreateThread({
    userIdA: userId,
    userIdB: targetUserId,
    category: categoryFromContext(context?.type),
    contextType: context?.type,
    contextId: context?.id,
  });

  return serializeThread(thread, userId);
}

async function requireParticipant(threadId: string, userId: string) {
  const thread = await findThreadById(threadId);
  if (!thread) {
    throw new HttpError("Sohbet bulunamadı", 404);
  }
  if (!thread.participantIds.some((id) => idOf(id) === userId)) {
    throw new HttpError("Bu sohbete erişim yetkiniz yok", 403);
  }
  return thread;
}

// Her katılımcının odasına KENDİ okunmamış sayısıyla birlikte yayınlanır → o hesabın tüm cihazları/oturumları aynı durumu alır.
async function emitToParticipants(
  participantIds: unknown[],
  event: string,
  build: (userId: string) => Promise<Record<string, unknown>>,
) {
  const io = getIO();
  if (!io) return;
  await Promise.all(
    participantIds.map(async (id) => {
      const target = idOf(id);
      io.to(userRoom(target)).emit(event, await build(target));
    }),
  );
}

function buildPreview(body: string): string {
  return body.length > 200 ? `${body.slice(0, 197)}...` : body;
}

async function senderName(userId: string): Promise<string> {
  const sender = await findUserById(userId);
  return sender ? sender.showcase.displayName || sender.email : "Bir kullanıcı";
}

async function publishNewMessage(thread: ThreadDoc & { participantIds: unknown[] }, message: MessageDoc, preview: string) {
  const threadId = idOf(thread._id);
  const updated = await touchThread(threadId, preview, message.createdAt);
  const serialized = serializeMessage(message);
  await emitToParticipants(thread.participantIds, "message:new", async (target) => ({
    threadId,
    message: serialized,
    thread: {
      id: threadId,
      lastMessageAt: updated?.lastMessageAt ?? message.createdAt,
      lastMessagePreview: updated?.lastMessagePreview ?? preview,
      unreadCount: await countUnreadInThread(threadId, target),
    },
    unreadThreads: await countUnreadThreads(target),
  }));
  return serialized;
}

export async function sendMessage(userId: string, threadId: string, input: { body: string; clientMessageId?: string }) {
  const thread = await requireParticipant(threadId, userId);

  // Tekrar gönderim (ağ kopması/yeniden deneme): aynı anahtar → mevcut mesaj, ikinci kayıt/bildirim/yayın yok.
  if (input.clientMessageId) {
    const existing = await findByClientMessageId(threadId, userId, input.clientMessageId);
    if (existing) return { message: serializeMessage(existing), created: false };
  }

  let message;
  try {
    message = await createMessage({ threadId, senderId: userId, body: input.body, clientMessageId: input.clientMessageId });
  } catch (error) {
    // Aynı anahtarla yarışan eşzamanlı iki istek: benzersiz indeks kaybedene mevcut mesajı döndürür.
    if (input.clientMessageId && error instanceof Error && (error as { code?: number }).code === 11000) {
      const raced = await findByClientMessageId(threadId, userId, input.clientMessageId);
      if (raced) return { message: serializeMessage(raced), created: false };
    }
    throw error;
  }

  const serialized = await publishNewMessage(thread, message, buildPreview(message.body));
  await notifyNewMessage(otherParticipant(thread.participantIds, userId), await senderName(userId), threadId);
  return { message: serialized, created: true };
}

export async function getThread(userId: string, threadId: string) {
  const thread = await requireParticipant(threadId, userId);
  return serializeThread(thread, userId);
}

export async function listThreads(userId: string, cursor?: string) {
  const { threads, hasMore } = await listThreadsByUser(userId, { cursor: parseCursor(cursor), limit: THREADS_PAGE_SIZE });

  const serialized = await Promise.all(threads.map((thread) => serializeThread(thread, userId)));
  const last = threads[threads.length - 1];
  const nextCursor = hasMore && last ? buildCursor(last.lastMessageAt, last._id) : null;

  return { threads: serialized, nextCursor };
}

// Mesajları LİSTELEMEK okundu işaretlemez: eski sayfaları okumak/yeniden eşitlemek okundu sayılmaz.
// Okundu işaretleme açıkça `markThreadRead` ile (sohbet ekranı açıkken) yapılır.
export async function listMessages(userId: string, threadId: string, cursor?: string) {
  await requireParticipant(threadId, userId);

  const { messages, hasMore } = await listMessagesByThread(threadId, { cursor: parseCursor(cursor), limit: MESSAGES_PAGE_SIZE });
  const last = messages[messages.length - 1];
  const nextCursor = hasMore && last ? buildCursor(last.createdAt, last._id) : null;

  return { messages: messages.map(serializeMessage), nextCursor };
}

export async function markThreadRead(userId: string, threadId: string) {
  const thread = await requireParticipant(threadId, userId);
  const messageIds = await markThreadMessagesRead(threadId, userId);

  if (messageIds.length > 0) {
    const readAt = new Date();
    await emitToParticipants(thread.participantIds, "message:read", async (target) => ({
      threadId,
      readerId: userId,
      messageIds,
      readAt,
      unreadCount: await countUnreadInThread(threadId, target),
      unreadThreads: await countUnreadThreads(target),
    }));
  }

  return { updated: messageIds.length, unreadThreads: await countUnreadThreads(userId) };
}

export async function getUnreadThreadCount(userId: string) {
  const count = await countUnreadThreads(userId);
  return { count };
}

function formatInviteSummary(scheduledAt: Date, timeZone: string): string {
  const text = new Intl.DateTimeFormat("tr-TR", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone }).format(scheduledAt);
  return `Görüşme daveti: ${text}`;
}

function assertValidTimeZone(timeZone: string): string {
  try {
    new Intl.DateTimeFormat("tr-TR", { timeZone });
    return timeZone;
  } catch {
    throw new HttpError("Geçersiz saat dilimi", 400);
  }
}

export async function sendInterviewInvite(
  userId: string,
  threadId: string,
  input: { scheduledAt: string; timeZone?: string; location: string; format: InterviewFormat; clientMessageId?: string },
) {
  const thread = await requireParticipant(threadId, userId);
  const inviter = await findUserById(userId);
  if (!inviter || !(EMPLOYER_ROLES as readonly string[]).includes(inviter.role)) {
    throw new HttpError("Görüşme daveti yalnızca kurum hesapları tarafından gönderilebilir", 403);
  }
  const scheduledAt = new Date(input.scheduledAt);
  if (scheduledAt.getTime() <= Date.now()) {
    throw new HttpError("Görüşme zamanı gelecekte olmalı", 400);
  }
  if (input.format === "in_person" && !input.location) {
    throw new HttpError("Yüz yüze görüşme için konum gerekli", 400);
  }
  const timeZone = assertValidTimeZone(input.timeZone || DEFAULT_TIME_ZONE);

  if (input.clientMessageId) {
    const existing = await findByClientMessageId(threadId, userId, input.clientMessageId);
    if (existing) return { message: serializeMessage(existing), created: false };
  }

  const summary = formatInviteSummary(scheduledAt, timeZone);
  const message = await createMessage({
    threadId,
    senderId: userId,
    body: summary,
    clientMessageId: input.clientMessageId,
    type: "interview_invite",
    invite: {
      inviterId: userId,
      contextType: thread.contextType ?? null,
      contextId: thread.contextId ?? null,
      scheduledAt,
      timeZone,
      location: input.location,
      format: input.format,
      status: "pending",
    },
  });

  const serialized = await publishNewMessage(thread, message, summary);
  await notifyInterviewInviteMessage(otherParticipant(thread.participantIds, userId), await senderName(userId), threadId);
  return { message: serialized, created: true };
}

export async function respondToInterviewInvite(
  userId: string,
  messageId: string,
  input: { action: "accept" } | { action: "propose_alternative"; alternativeAt: string },
) {
  const message = await findMessageById(messageId);
  if (!message || message.type !== "interview_invite" || !message.invite) {
    throw new HttpError("Görüşme daveti bulunamadı", 404);
  }
  const threadId = idOf(message.threadId);
  const thread = await requireParticipant(threadId, userId);

  if (idOf(message.invite.inviterId) === userId) {
    throw new HttpError("Kendi davetinize yanıt veremezsiniz", 403);
  }
  if (message.invite.status !== "pending") {
    throw new HttpError("Bu davet zaten yanıtlandı", 409);
  }

  let alternativeAt: Date | null = null;
  if (input.action === "propose_alternative") {
    alternativeAt = new Date(input.alternativeAt);
    if (alternativeAt.getTime() <= Date.now()) throw new HttpError("Önerilen zaman gelecekte olmalı", 400);
    if (alternativeAt.getTime() === message.invite.scheduledAt.getTime()) throw new HttpError("Önerilen zaman mevcut zamandan farklı olmalı", 400);
  }

  const updated = await respondToInvite(messageId, {
    status: input.action === "accept" ? "accepted" : "reschedule_requested",
    alternativeAt,
  });
  // Atomik koşul tutmadıysa başka bir yanıt öne geçmiştir.
  if (!updated) throw new HttpError("Bu davet zaten yanıtlandı", 409);

  const serialized = serializeMessage(updated);
  await emitToParticipants(thread.participantIds, "message:updated", async () => ({ threadId, message: serialized }));
  await notifyInterviewResponse(idOf(updated.invite!.inviterId), await senderName(userId), input.action === "accept" ? "accepted" : "reschedule_requested", threadId);
  return serialized;
}
