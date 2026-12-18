import { Types } from "mongoose";
import { CaseDraftModel } from "../models/CaseDraft";

export function listByUser(userId: string) {
  return CaseDraftModel.find({ userId: new Types.ObjectId(userId) }).sort({ updatedAt: -1 });
}
export function createDraft(userId: string, input: { title: string; description: string; specialties: string[]; images: { storageKey: string; stage: string }[]; patientConsentConfirmed: boolean; consentDocumentKey?: string; sharingScope: "colleagues" | "public" }) {
  return CaseDraftModel.create({ ...input, userId: new Types.ObjectId(userId) });
}
export function updateDraft(userId: string, id: string, input: { title: string; description: string; specialties: string[]; images: { storageKey: string; stage: string }[]; patientConsentConfirmed: boolean; consentDocumentKey?: string; sharingScope: "colleagues" | "public" }) {
  return CaseDraftModel.findOneAndUpdate({ _id: id, userId: new Types.ObjectId(userId) }, input, { new: true });
}
export function deleteDraft(userId: string, id: string) {
  return CaseDraftModel.findOneAndDelete({ _id: id, userId: new Types.ObjectId(userId) });
}
