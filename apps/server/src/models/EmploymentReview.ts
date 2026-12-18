import { Schema, model, type InferSchemaType } from "mongoose";

const employmentReviewSchema = new Schema({
  jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
  candidateId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  employerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  jobTitle: { type: String, required: true, trim: true, maxlength: 150 },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  reviewNote: { type: String, trim: true, maxlength: 500, default: "" },
}, { timestamps: true });
employmentReviewSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });
employmentReviewSchema.index({ status: 1, createdAt: -1 });

export type EmploymentReview = InferSchemaType<typeof employmentReviewSchema>;
export const EmploymentReviewModel = model("EmploymentReview", employmentReviewSchema);
