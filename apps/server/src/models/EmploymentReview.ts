import { Schema, model, type InferSchemaType } from "mongoose";

export const EMPLOYMENT_MILESTONES = ["first_day", "month_1", "month_3"] as const;
export type EmploymentMilestone = (typeof EMPLOYMENT_MILESTONES)[number];
export const EMPLOYMENT_EXPERIENCES = ["better", "as_expected", "harder"] as const;
export const EMPLOYMENT_REVIEW_STATUSES = ["pending", "published", "rejected"] as const;
export type EmploymentReviewStatus = (typeof EMPLOYMENT_REVIEW_STATUSES)[number];

// Figma H8/H8b · işe giriş yorumu. Kabul edilmiş bir başvuru sahibi, işyeri hakkında yorum yazar;
// Dentsocia incelemeden sonra klinik sayfasında yayınlanır. `anonymous` ise yazar adı gösterilmez
// ("Doğrulanmış çalışan olarak").
const employmentReviewSchema = new Schema(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true },
    orgId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    milestone: { type: String, enum: EMPLOYMENT_MILESTONES, required: true },
    experience: { type: String, enum: EMPLOYMENT_EXPERIENCES, required: true },
    comment: { type: String, trim: true, maxlength: 500, default: "" },
    anonymous: { type: Boolean, default: true },
    status: { type: String, enum: EMPLOYMENT_REVIEW_STATUSES, default: "pending" },
    moderatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    moderatedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

employmentReviewSchema.index({ applicationId: 1, milestone: 1 }, { unique: true });
employmentReviewSchema.index({ orgId: 1, status: 1, createdAt: -1 });
employmentReviewSchema.index({ status: 1, createdAt: 1 });

export type EmploymentReview = InferSchemaType<typeof employmentReviewSchema>;
export const EmploymentReviewModel = model("EmploymentReview", employmentReviewSchema);
