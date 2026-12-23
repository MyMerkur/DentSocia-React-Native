import mongoose from "mongoose";
import { env } from "./env";
import { logger } from "../utils/logger";
import { migrateThreads } from "../utils/threadMigration";

export async function connectDB(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.ATLAS_URI_DEV);
  logger.info("MongoDB connected");
  await migrateThreads();
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
