import { Schema, model, type InferSchemaType } from "mongoose";

const savedJobSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
}, { timestamps: true });

savedJobSchema.index({ userId: 1, jobId: 1 }, { unique: true });
savedJobSchema.index({ userId: 1, createdAt: -1 });

export type SavedJob = InferSchemaType<typeof savedJobSchema>;
export const SavedJobModel = model("SavedJob", savedJobSchema);
