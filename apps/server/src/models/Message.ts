import { Schema, model, type InferSchemaType } from "mongoose";

export const MESSAGE_TYPES = ["text", "interview_invite"] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

export const INTERVIEW_FORMATS = ["in_person", "online", "phone"] as const;
export type InterviewFormat = (typeof INTERVIEW_FORMATS)[number];

// pending → accepted | reschedule_requested. Durumu yalnızca sunucu değiştirir.
export const INTERVIEW_STATUSES = ["pending", "accepted", "reschedule_requested"] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

const interviewInviteSchema = new Schema(
  {
    inviterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    contextType: { type: String, default: null },
    contextId: { type: Schema.Types.ObjectId, default: null },
    scheduledAt: { type: Date, required: true },
    timeZone: { type: String, trim: true, maxlength: 64, default: "" },
    location: { type: String, trim: true, maxlength: 200, default: "" },
    format: { type: String, enum: INTERVIEW_FORMATS, required: true },
    status: { type: String, enum: INTERVIEW_STATUSES, default: "pending" },
    alternativeAt: { type: Date, default: null },
    respondedAt: { type: Date, default: null },
  },
  { _id: false },
);

const messageSchema = new Schema(
  {
    threadId: { type: Schema.Types.ObjectId, ref: "Thread", required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // İstemcinin ürettiği tekrar-gönderim anahtarı: aynı (thread, gönderen, anahtar) ikinci kayıt oluşturmaz.
    clientMessageId: { type: String, trim: true, maxlength: 64 },
    type: { type: String, enum: MESSAGE_TYPES, default: "text" },
    body: { type: String, trim: true, maxlength: 2000, required: true },
    invite: { type: interviewInviteSchema, default: undefined },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

messageSchema.index({ threadId: 1, createdAt: 1, _id: 1 });
messageSchema.index(
  { threadId: 1, senderId: 1, clientMessageId: 1 },
  { unique: true, partialFilterExpression: { clientMessageId: { $type: "string" } } },
);

export type Message = InferSchemaType<typeof messageSchema>;

export const MessageModel = model("Message", messageSchema);
