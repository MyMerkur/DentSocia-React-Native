import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { listSavedCasesHandler, saveCaseHandler, unsaveCaseHandler } from "../controllers/savedCase.controller";

export const savedCaseRouter = Router();
savedCaseRouter.use(requireAuth);
savedCaseRouter.get("/cases/saved", listSavedCasesHandler);
savedCaseRouter.put("/cases/:caseId/saved", saveCaseHandler);
savedCaseRouter.delete("/cases/:caseId/saved", unsaveCaseHandler);
