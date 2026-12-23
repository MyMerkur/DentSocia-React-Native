import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "../middlewares/auth";
import { requireAdmin } from "../middlewares/requireAdmin";
import * as service from "../services/employmentReview.service";

export const employmentReviewRouter = Router();

type Handler = (userId: string, req: Request) => Promise<unknown>;
function wrap(status: number, handler: Handler) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as unknown as { user: { id: string } }).user.id;
      const result = await handler(userId, req);
      if (status === 204) res.status(204).send();
      else res.status(status).json(result);
    } catch (error) {
      next(error);
    }
  };
}

employmentReviewRouter.use(requireAuth);
employmentReviewRouter.post(
  "/employment-reviews",
  wrap(201, (userId, req) => service.createEmploymentReview(userId, service.createEmploymentReviewSchema.parse(req.body))),
);
employmentReviewRouter.get(
  "/employment-reviews/mine",
  wrap(200, async (userId) => ({ reviews: await service.listMyEmploymentReviews(userId) })),
);
employmentReviewRouter.get(
  "/employment-reviews/pending",
  requireAdmin,
  wrap(200, async () => ({ reviews: await service.listPendingForAdmin() })),
);
employmentReviewRouter.get(
  "/orgs/:orgId/employment-reviews",
  wrap(200, async (_userId, req) => ({ reviews: await service.listPublishedForOrg(req.params.orgId!) })),
);
employmentReviewRouter.patch(
  "/employment-reviews/:id",
  wrap(200, (userId, req) => service.updateEmploymentReview(userId, req.params.id!, service.updateEmploymentReviewSchema.parse(req.body))),
);
employmentReviewRouter.delete(
  "/employment-reviews/:id",
  wrap(204, (userId, req) => service.deleteEmploymentReview(userId, req.params.id!)),
);
employmentReviewRouter.post(
  "/employment-reviews/:id/moderate",
  requireAdmin,
  wrap(200, (userId, req) =>
    service.moderateEmploymentReview(userId, req.params.id!, service.moderateEmploymentReviewSchema.parse(req.body).decision),
  ),
);
