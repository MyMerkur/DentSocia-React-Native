import { Schema, model } from "mongoose";

export const VIEW_KINDS = ["case", "profile"] as const;
export type ViewKind = (typeof VIEW_KINDS)[number];

// Haftalık özet (Figma H2b) için görüntüleme sayacı. Aynı kişi aynı hedefi günde bir kez sayılır.
const viewEventSchema = new Schema(
  {
    kind: { type: String, enum: VIEW_KINDS, required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    viewerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

viewEventSchema.index({ kind: 1, targetId: 1, viewerId: 1, day: 1 }, { unique: true });
viewEventSchema.index({ ownerId: 1, kind: 1, createdAt: -1 });

export const ViewEventModel = model("ViewEvent", viewEventSchema);
