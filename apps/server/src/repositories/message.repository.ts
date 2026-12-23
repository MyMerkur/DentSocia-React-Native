import { Types } from "mongoose";
import { MessageModel } from "../models/Message";
import { ThreadModel } from "../models/Thread";

type NewMessage = {
  threadId: string;
  senderId: string;
  body: string;
  clientMessageId?: string;
  type?: "text" | "interview_invite";
  invite?: Record<string, unknown>;
};

export async function createMessage(input: NewMessage) {
  return MessageModel.create({
    threadId: new Types.ObjectId(input.threadId),
    senderId: new Types.ObjectId(input.senderId),
    body: input.body,
    ...(input.clientMessageId ? { clientMessageId: input.clientMessageId } : {}),
    ...(input.type ? { type: input.type } : {}),
    ...(input.invite ? { invite: input.invite } : {}),
  });
}

export async function findByClientMessageId(threadId: string, senderId: string, clientMessageId: string) {
  return MessageModel.findOne({
    threadId: new Types.ObjectId(threadId),
    senderId: new Types.ObjectId(senderId),
    clientMessageId,
  });
}

export async function findMessageById(id: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  return MessageModel.findById(id);
}

// Kararlı sıralama: (createdAt, _id) çifti — aynı milisaniyedeki mesajlar yer değiştirmez, sayfalama kayıp/çift üretmez.
export async function listMessagesByThread(threadId: string, params: { cursor?: { date: Date; id?: string }; limit: number }) {
  const query: Record<string, unknown> = { threadId: new Types.ObjectId(threadId) };
  if (params.cursor) {
    const { date, id } = params.cursor;
    query.$or = id
      ? [{ createdAt: { $lt: date } }, { createdAt: date, _id: { $lt: new Types.ObjectId(id) } }]
      : [{ createdAt: { $lt: date } }];
  }

  const messages = await MessageModel.find(query)
    .sort({ createdAt: -1, _id: -1 })
    .limit(params.limit + 1);

  const hasMore = messages.length > params.limit;
  return { messages: hasMore ? messages.slice(0, params.limit) : messages, hasMore };
}

// Yalnızca okuyucunun KARŞI taraftan aldığı okunmamış mesajları işaretler; işaretlenen id'leri döndürür.
export async function markThreadMessagesRead(threadId: string, readerId: string): Promise<string[]> {
  const filter = {
    threadId: new Types.ObjectId(threadId),
    senderId: { $ne: new Types.ObjectId(readerId) },
    read: false,
  };
  const ids = await MessageModel.distinct("_id", filter);
  if (ids.length === 0) return [];
  await MessageModel.updateMany({ _id: { $in: ids }, read: false }, { read: true });
  return ids.map((id) => String(id));
}

export async function countUnreadThreads(userId: string): Promise<number> {
  const threadIds = await MessageModel.distinct("threadId", {
    senderId: { $ne: new Types.ObjectId(userId) },
    read: false,
  });
  if (threadIds.length === 0) {
    return 0;
  }

  return ThreadModel.countDocuments({
    _id: { $in: threadIds },
    participantIds: new Types.ObjectId(userId),
  });
}

export async function countUnreadInThread(threadId: string, userId: string): Promise<number> {
  return MessageModel.countDocuments({
    threadId: new Types.ObjectId(threadId),
    senderId: { $ne: new Types.ObjectId(userId) },
    read: false,
  });
}

// Davet yanıtı: yalnızca hâlâ beklemedeyse (atomik) güncellenir → yinelenen/yarışan yanıt ikinci kez işlenmez.
export async function respondToInvite(
  messageId: string,
  update: { status: "accepted" | "reschedule_requested"; alternativeAt?: Date | null },
) {
  return MessageModel.findOneAndUpdate(
    { _id: new Types.ObjectId(messageId), type: "interview_invite", "invite.status": "pending" },
    {
      $set: {
        "invite.status": update.status,
        "invite.alternativeAt": update.alternativeAt ?? null,
        "invite.respondedAt": new Date(),
      },
    },
    { new: true },
  );
}
