import mongoose from "mongoose";
import { ThreadModel, buildThreadKey, type ThreadContextType } from "../models/Thread";
import { logger } from "./logger";

// Eski şema: participantsKey benzersizdi (çift başına tek sohbet). Yeni şema bağlam başına tek sohbet.
// Mevcut konuşmalar silinmez: eski benzersiz indeks kaldırılır, kayıtlara threadKey eklenir. Tekrar çalıştırmak güvenlidir.
export async function migrateThreads(): Promise<void> {
  try {
    const collection = mongoose.connection.collection("threads");
    const indexes = await collection.indexes().catch(() => []);
    const legacyUnique = indexes.find((index) => index.name === "participantsKey_1" && index.unique);
    if (legacyUnique) {
      await collection.dropIndex("participantsKey_1");
      logger.info("threads.migration.dropped_legacy_unique_index");
    }

    const legacy = await ThreadModel.find({ threadKey: { $exists: false } });
    for (const thread of legacy) {
      const [a, b] = thread.participantIds.map((id) => id.toString());
      if (!a || !b) continue;
      thread.threadKey = buildThreadKey(a, b, thread.contextType as ThreadContextType | null, thread.contextId?.toString() ?? null);
      await thread.save().catch(() => undefined);
    }
    if (legacy.length > 0) logger.info("threads.migration.backfilled", { count: legacy.length });

    await ThreadModel.createIndexes();
  } catch (error) {
    logger.error("threads.migration.failed", { error: error instanceof Error ? error.message : String(error) });
  }
}
