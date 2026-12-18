import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import * as savedCaseService from "../services/savedCase.service";

export async function listSavedCasesHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json({ cases: await savedCaseService.listMySavedCases(req.user!.id) });
  } catch (error) { next(error); }
}

export async function saveCaseHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await savedCaseService.saveCaseForUser(req.user!.id, req.params.caseId!));
  } catch (error) { next(error); }
}

export async function unsaveCaseHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await savedCaseService.unsaveCaseForUser(req.user!.id, req.params.caseId!));
  } catch (error) { next(error); }
}
