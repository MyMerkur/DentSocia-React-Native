import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import { createCaseSchema, imageUploadUrlSchema, feedQuerySchema, saveCaseDraftSchema } from "../validators/case.validator";
import { generateCaseDraftSchema } from "../validators/caseDraft.validator";
import * as caseService from "../services/case.service";
import { generateCaseDraft, AiDraftNotConfiguredError } from "../services/caseDraft.service";
import { HttpError } from "../utils/httpError";

export async function imageUploadUrlHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { contentType } = imageUploadUrlSchema.parse(req.body);
    const result = await caseService.requestImageUploadUrl(req.user!.id, contentType);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function createCaseHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = createCaseSchema.parse(req.body);
    const result = await caseService.createCase(req.user!.id, input);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function feedHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const query = feedQuerySchema.parse(req.query);
    const result = await caseService.getFeed(query, req.user!.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function generateCaseDraftHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = generateCaseDraftSchema.parse(req.body);
    const result = await generateCaseDraft(req.user!.id, input);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof AiDraftNotConfiguredError) {
      return next(new HttpError("AI servisi yapılandırılmamış", 503));
    }
    next(error);
  }
}

export async function caseDraftsHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (req.method === "GET") return res.status(200).json({ drafts: await caseService.listCaseDrafts(req.user!.id) });
    if (req.method === "DELETE") return res.status(200).json(await caseService.deleteCaseDraft(req.user!.id, req.params.draftId!));
    const input = saveCaseDraftSchema.parse(req.body);
    const result = await caseService.saveCaseDraft(req.user!.id, input, req.params.draftId);
    return res.status(req.params.draftId ? 200 : 201).json(result);
  } catch (error) { return next(error); }
}
