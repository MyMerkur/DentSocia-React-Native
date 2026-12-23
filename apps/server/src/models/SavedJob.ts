import { Schema, model } from "mongoose";

// Figma H3/H4 · ilan kaydetme (yer imi).
const savedJobSchema = new Schema(
  {
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

savedJobSchema.index({ jobId: 1, userId: 1 }, { unique: true });
savedJobSchema.index({ userId: 1, createdAt: -1 });

export const SavedJobModel = model("SavedJob", savedJobSchema);
