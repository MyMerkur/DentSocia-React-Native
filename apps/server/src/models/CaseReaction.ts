import { Schema, model, type InferSchemaType } from "mongoose";

// Vaka beğenisi ve kaydı (Figma H9/H13/H13b). Kullanıcı başına vaka başına en fazla bir kayıt —
// unique index çifte tıklamayı idempotent yapar.
const likeSchema = new Schema(
  {
    caseId: { type: Schema.Types.ObjectId, ref: "Case", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);
likeSchema.index({ caseId: 1, userId: 1 }, { unique: true });

const saveSchema = new Schema(
  {
    caseId: { type: Schema.Types.ObjectId, ref: "Case", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);
saveSchema.index({ caseId: 1, userId: 1 }, { unique: true });
saveSchema.index({ userId: 1, createdAt: -1 });

export type CaseLike = InferSchemaType<typeof likeSchema>;
export type CaseSave = InferSchemaType<typeof saveSchema>;

export const CaseLikeModel = model("CaseLike", likeSchema);
export const CaseSaveModel = model("CaseSave", saveSchema);
