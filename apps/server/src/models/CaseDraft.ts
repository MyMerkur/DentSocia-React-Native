import { Schema, model, type InferSchemaType } from "mongoose";
import { MICRO_COMPETENCY_TAGS } from "@dentsocia/shared-constants";
import { CASE_STAGES } from "./Case";

const caseDraftSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, trim: true, maxlength: 150, default: "" },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  specialties: { type: [String], enum: MICRO_COMPETENCY_TAGS, default: [] },
  images: { type: [{ storageKey: { type: String, required: true }, stage: { type: String, enum: CASE_STAGES, required: true } }], default: [] },
  patientConsentConfirmed: { type: Boolean, default: false },
  consentDocumentKey: { type: String },
  sharingScope: { type: String, enum: ["colleagues", "public"], default: "colleagues" },
}, { timestamps: true });

export type CaseDraft = InferSchemaType<typeof caseDraftSchema>;
export const CaseDraftModel = model("CaseDraft", caseDraftSchema);
