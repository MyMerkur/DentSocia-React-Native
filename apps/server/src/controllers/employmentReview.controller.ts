import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import { createEmploymentReviewSchema, moderateEmploymentReviewSchema } from "../validators/employmentReview.validator";
import * as reviewService from "../services/employmentReview.service";

export async function listMyEmploymentReviewsHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try { res.status(200).json({ reviews: await reviewService.listMine(req.user!.id) }); } catch (error) { next(error); }
}
export async function listPendingEmploymentReviewsHandler(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try { res.status(200).json({ reviews: await reviewService.listPendingForModeration() }); } catch (error) { next(error); }
}
export async function moderateEmploymentReviewHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const body = moderateEmploymentReviewSchema.parse(req.body);
    res.status(200).json(await reviewService.moderate(req.params.reviewId!, body.status, body.reviewNote));
  } catch (error) { next(error); }
}
export async function submitEmploymentReviewHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const body = createEmploymentReviewSchema.parse(req.body);
    res.status(201).json(await reviewService.submit(req.user!.id, req.params.jobId!, body.rating, body.comment));
  } catch (error) { next(error); }
}
