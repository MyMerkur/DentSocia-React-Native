import { Schema, model, type InferSchemaType } from "mongoose";

export const CASE_COMMENT_MAX_LENGTH = 500;

const caseCommentSchema = new Schema(
  {
    caseId: { type: Schema.Types.ObjectId, ref: "Case", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, maxlength: CASE_COMMENT_MAX_LENGTH },
  },
  { timestamps: true },
);

caseCommentSchema.index({ caseId: 1, createdAt: -1 });

export type CaseComment = InferSchemaType<typeof caseCommentSchema>;

export const CaseCommentModel = model("CaseComment", caseCommentSchema);
