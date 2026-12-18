import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { listSavedJobsHandler, saveJobHandler, unsaveJobHandler } from "../controllers/savedJob.controller";

export const savedJobRouter = Router();
savedJobRouter.use(requireAuth);
savedJobRouter.get("/jobs/saved", listSavedJobsHandler);
savedJobRouter.put("/jobs/:jobId/saved", saveJobHandler);
savedJobRouter.delete("/jobs/:jobId/saved", unsaveJobHandler);
