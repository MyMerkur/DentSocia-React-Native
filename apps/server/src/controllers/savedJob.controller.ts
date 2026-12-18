import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import * as savedJobService from "../services/savedJob.service";

export async function listSavedJobsHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try { res.status(200).json({ jobs: await savedJobService.listMySavedJobs(req.user!.id) }); }
  catch (error) { next(error); }
}
export async function saveJobHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try { res.status(200).json(await savedJobService.saveJobForUser(req.user!.id, req.params.jobId!)); }
  catch (error) { next(error); }
}
export async function unsaveJobHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try { res.status(200).json(await savedJobService.unsaveJobForUser(req.user!.id, req.params.jobId!)); }
  catch (error) { next(error); }
}
