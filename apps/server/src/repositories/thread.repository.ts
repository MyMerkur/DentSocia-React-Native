import { Types } from "mongoose";
import { ThreadModel, buildParticipantsKey, buildThreadKey, type ThreadCategory, type ThreadContextType } from "../models/Thread";

interface FindOrCreateThreadInput {
  userIdA: string;
  userIdB: string;
  category: ThreadCategory;
  contextType?: ThreadContextType;
  contextId?: string;
}

// Eski kayıtlar (threadKey yok): aynı çift ve aynı bağlam ise o konuşma sahiplenilir, silinmez/çoğaltılmaz.
async function adoptLegacyThread(participantsKey: string, threadKey: string, contextType?: ThreadContextType, contextId?: string) {
  const legacy = await ThreadModel.findOne({
    participantsKey,
    threadKey: { $exists: false },
    contextType: contextType ?? null,
    contextId: contextId ? new Types.ObjectId(contextId) : null,
  });
  if (!legacy) return null;
  try {
    legacy.threadKey = threadKey;
    await legacy.save();
  } catch {
    return ThreadModel.findOne({ threadKey });
  }
  return legacy;
}

// threadKey üzerindeki benzersiz indeks gerçek eşzamanlılık korumasıdır: aynı anda başlatılan iki istek
// "henüz yok" kontrolünü geçip çakışsa bile biri mevcut sohbeti döndürür.
export async function findOrCreateThread(data: FindOrCreateThreadInput) {
  const participantsKey = buildParticipantsKey(data.userIdA, data.userIdB);
  const threadKey = buildThreadKey(data.userIdA, data.userIdB, data.contextType, data.contextId);

  const existing = (await ThreadModel.findOne({ threadKey })) ?? (await adoptLegacyThread(participantsKey, threadKey, data.contextType, data.contextId));
  if (existing) return existing;

  try {
    return await ThreadModel.create({
      participantIds: [new Types.ObjectId(data.userIdA), new Types.ObjectId(data.userIdB)],
      participantsKey,
      threadKey,
      category: data.category,
      contextType: data.contextType ?? null,
      contextId: data.contextId ? new Types.ObjectId(data.contextId) : null,
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && (error as { code?: number }).code === 11000) {
      const raced = await ThreadModel.findOne({ threadKey });
      if (raced) return raced;
    }
    throw error;
  }
}

export async function findThreadById(id: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  return ThreadModel.findById(id);
}

// Hiç mesaj gönderilmemiş (önizlemesi boş) sohbetler listelenmez: "mesaj yaz" ekranından çıkınca boş satır kalmaz.
export async function listThreadsByUser(userId: string, params: { cursor?: { date: Date; id?: string }; limit: number }) {
  const query: Record<string, unknown> = {
    participantIds: new Types.ObjectId(userId),
    lastMessagePreview: { $ne: "" },
  };
  if (params.cursor) {
    const { date, id } = params.cursor;
    query.$or = id
      ? [{ lastMessageAt: { $lt: date } }, { lastMessageAt: date, _id: { $lt: new Types.ObjectId(id) } }]
      : [{ lastMessageAt: { $lt: date } }];
  }

  const threads = await ThreadModel.find(query)
    .sort({ lastMessageAt: -1, _id: -1 })
    .limit(params.limit + 1);

  const hasMore = threads.length > params.limit;
  return { threads: hasMore ? threads.slice(0, params.limit) : threads, hasMore };
}

// Sıralama geriye gitmesin: yalnızca daha yeni bir mesaj önizlemeyi/zamanı günceller (yarışta eski mesaj ezmez).
export async function touchThread(threadId: string, lastMessagePreview: string, at: Date) {
  const updated = await ThreadModel.findOneAndUpdate(
    { _id: threadId, lastMessageAt: { $lte: at } },
    { lastMessageAt: at, lastMessagePreview },
    { new: true },
  );
  return updated ?? ThreadModel.findById(threadId);
}
