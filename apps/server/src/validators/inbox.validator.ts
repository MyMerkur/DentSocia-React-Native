import { z } from "zod";
import { THREAD_CONTEXT_TYPES } from "../models/Thread";
import { INTERVIEW_FORMATS } from "../models/Message";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Geçersiz kimlik");

export const startThreadSchema = z
  .object({
    targetUserId: objectId,
    contextType: z.enum(THREAD_CONTEXT_TYPES).optional(),
    contextId: objectId.optional(),
  })
  .strict()
  .refine((value) => Boolean(value.contextType) === Boolean(value.contextId), {
    message: "Bağlam türü ve kimliği birlikte verilmeli",
    path: ["contextId"],
  });

const messageBody = z.string().trim().min(1, "Mesaj boş olamaz").max(2000, "Mesaj en fazla 2000 karakter olabilir");
const clientMessageId = z.string().trim().min(8).max(64).regex(/^[\w-]+$/);

export const sendMessageSchema = z.object({ body: messageBody, clientMessageId: clientMessageId.optional() }).strict();

export const sendInterviewInviteSchema = z
  .object({
    scheduledAt: z.string().datetime({ offset: true }),
    timeZone: z.string().trim().max(64).optional(),
    location: z.string().trim().max(200).default(""),
    format: z.enum(INTERVIEW_FORMATS),
    clientMessageId: clientMessageId.optional(),
  })
  .strict();

export const interviewResponseSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept") }).strict(),
  z.object({ action: z.literal("propose_alternative"), alternativeAt: z.string().datetime({ offset: true }) }).strict(),
]);

// İmleç: "<ISO tarih>" (eski istemciler) veya "<ISO tarih>~<24 haneli id>" (kararlı sıralama için).
export const cursorQuerySchema = z.object({
  cursor: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z(~[a-f0-9]{24})?$/i)
    .optional(),
});

export function parseCursor(cursor?: string): { date: Date; id?: string } | undefined {
  if (!cursor) return undefined;
  const [iso, id] = cursor.split("~");
  return { date: new Date(iso!), id };
}

export function buildCursor(date: Date, id: unknown): string {
  return `${date.toISOString()}~${String(id)}`;
}
