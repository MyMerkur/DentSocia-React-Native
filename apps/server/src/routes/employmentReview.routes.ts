import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { listMyEmploymentReviewsHandler, submitEmploymentReviewHandler, listPendingEmploymentReviewsHandler, moderateEmploymentReviewHandler } from "../controllers/employmentReview.controller";
import { requireAdmin } from "../middlewares/requireAdmin";

export const employmentReviewRouter = Router();
employmentReviewRouter.use(requireAuth);
employmentReviewRouter.get("/employment-reviews/mine", listMyEmploymentReviewsHandler);
employmentReviewRouter.post("/jobs/:jobId/employment-review", submitEmploymentReviewHandler);
const moderationRouter = Router();
moderationRouter.use(requireAuth, requireAdmin);
moderationRouter.get("/employment-reviews/pending", listPendingEmploymentReviewsHandler);
moderationRouter.post("/employment-reviews/:reviewId/moderate", moderateEmploymentReviewHandler);
export { moderationRouter as employmentReviewModerationRouter };
