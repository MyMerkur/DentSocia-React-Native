import { Schema, model, type InferSchemaType } from "mongoose";

export const THREAD_CATEGORIES = ["job", "case", "general"] as const;
export type ThreadCategory = (typeof THREAD_CATEGORIES)[number];

export const THREAD_CONTEXT_TYPES = ["job", "case", "org"] as const;
export type ThreadContextType = (typeof THREAD_CONTEXT_TYPES)[number];

// Ürün kuralı: iki kullanıcı arasında BAĞLAM başına tek konuşma vardır.
//   threadKey = "<küçük id>:<büyük id>|<bağlam türü>:<bağlam id>"  (bağlamsız: "|general")
// Aynı iki kişi farklı ilan/vaka hakkında konuşuyorsa ayrı sohbetlerdir; böylece kategori (İş/Vaka/Genel)
// ve bağlam asla sessizce yanlış kalmaz. Aynı bağlam için tekrar başlatmak aynı sohbeti döndürür.
// `participantsKey` yalnızca eski kayıtlar ve sorgular için tutulur (artık benzersiz değil).
const threadSchema = new Schema(
  {
    participantIds: { type: [Schema.Types.ObjectId], ref: "User", required: true },
    participantsKey: { type: String, required: true, index: true },
    threadKey: { type: String, index: { unique: true, sparse: true } },
    category: { type: String, enum: THREAD_CATEGORIES, required: true },
    contextType: { type: String, enum: THREAD_CONTEXT_TYPES, default: null },
    contextId: { type: Schema.Types.ObjectId, default: null },
    lastMessageAt: { type: Date, default: Date.now },
    lastMessagePreview: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { timestamps: true },
);

threadSchema.index({ participantIds: 1, lastMessageAt: -1 });

export type Thread = InferSchemaType<typeof threadSchema>;

export const ThreadModel = model("Thread", threadSchema);

export function buildParticipantsKey(userIdA: string, userIdB: string): string {
  return [userIdA, userIdB].sort().join(":");
}

export function buildThreadKey(userIdA: string, userIdB: string, contextType?: ThreadContextType | null, contextId?: string | null): string {
  const context = contextType && contextId ? `${contextType}:${contextId}` : "general";
  return `${buildParticipantsKey(userIdA, userIdB)}|${context}`;
}
