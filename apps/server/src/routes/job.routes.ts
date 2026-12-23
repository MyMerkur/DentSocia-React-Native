import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import {
  createJobHandler,
  listJobsHandler,
  listMyJobsHandler,
  updateJobStatusHandler,
  extendJobHandler,
  markJobFilledHandler,
  listSavedJobsHandler,
  setJobSavedHandler,
} from "../controllers/job.controller";

export const jobRouter = Router();

jobRouter.use(requireAuth);
jobRouter.post("/jobs", createJobHandler);
jobRouter.get("/jobs", listJobsHandler);
jobRouter.get("/jobs/mine", listMyJobsHandler);
jobRouter.get("/jobs/saved", listSavedJobsHandler);
jobRouter.put("/jobs/:jobId/save", setJobSavedHandler);
jobRouter.delete("/jobs/:jobId/save", setJobSavedHandler);
jobRouter.patch("/jobs/:jobId/status", updateJobStatusHandler);
jobRouter.post("/jobs/:jobId/extend", extendJobHandler);
jobRouter.post("/jobs/:jobId/mark-filled", markJobFilledHandler);
