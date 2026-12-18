import { Schema, model, type InferSchemaType } from "mongoose";

const savedCaseSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    caseId: { type: Schema.Types.ObjectId, ref: "Case", required: true },
  },
  { timestamps: true },
);

savedCaseSchema.index({ userId: 1, caseId: 1 }, { unique: true });
savedCaseSchema.index({ userId: 1, createdAt: -1 });

export type SavedCase = InferSchemaType<typeof savedCaseSchema>;
export const SavedCaseModel = model("SavedCase", savedCaseSchema);
