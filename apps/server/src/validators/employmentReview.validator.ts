import { z } from "zod";

export const createEmploymentReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).default(""),
}).strict();
export const moderateEmploymentReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  reviewNote: z.string().max(500).default(""),
}).strict();
