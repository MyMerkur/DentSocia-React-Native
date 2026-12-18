import { Schema, model, type InferSchemaType } from "mongoose";

const schema = new Schema({ userId: { type: Schema.Types.ObjectId, ref: "User", required: true }, announcementId: { type: Schema.Types.ObjectId, ref: "Announcement", required: true } }, { timestamps: true });
schema.index({ userId: 1, announcementId: 1 }, { unique: true });
schema.index({ userId: 1, createdAt: -1 });
export type SavedAnnouncement = InferSchemaType<typeof schema>;
export const SavedAnnouncementModel = model("SavedAnnouncement", schema);
