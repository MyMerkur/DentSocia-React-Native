import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import {
  createCaseSchema,
  imageUploadUrlSchema,
  feedQuerySchema,
  commentBodySchema,
} from "../validators/case.validator";
import { generateCaseDraftSchema } from "../validators/caseDraft.validator";
import * as caseService from "../services/case.service";
import { generateCaseDraft, AiDraftNotConfiguredError } from "../services/caseDraft.service";
import { HttpError } from "../utils/httpError";

type Handler = (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;

// Tüm handler'lar aynı try/catch → next(error) kalıbını kullanıyordu; tek yerde topluyoruz.
function handle(fn: (req: AuthenticatedRequest, res: Response) => Promise<void>): Handler {
  return async (req, res, next) => {
    try {
      await fn(req, res);
    } catch (error) {
      next(error);
    }
  };
}

export const imageUploadUrlHandler = handle(async (req, res) => {
  const { contentType } = imageUploadUrlSchema.parse(req.body);
  res.status(200).json(await caseService.requestImageUploadUrl(req.user!.id, contentType));
});

export const createCaseHandler = handle(async (req, res) => {
  const input = createCaseSchema.parse(req.body);
  res.status(201).json(await caseService.createCase(req.user!.id, input));
});

export const feedHandler = handle(async (req, res) => {
  const query = feedQuerySchema.parse(req.query);
  res.status(200).json(await caseService.getFeed(req.user!.id, query));
});

export const getCaseHandler = handle(async (req, res) => {
  res.status(200).json(await caseService.getCase(req.user!.id, req.params.caseId!));
});

export const listDraftsHandler = handle(async (req, res) => {
  res.status(200).json(await caseService.listMyDrafts(req.user!.id));
});

export const publishDraftHandler = handle(async (req, res) => {
  res.status(200).json(await caseService.publishDraft(req.user!.id, req.params.caseId!));
});

export const updateDraftHandler = handle(async (req, res) => {
  const input = createCaseSchema.parse(req.body);
  res.status(200).json(await caseService.updateDraft(req.user!.id, req.params.caseId!, input));
});

export const deleteCaseHandler = handle(async (req, res) => {
  await caseService.deleteMyCase(req.user!.id, req.params.caseId!);
  res.status(204).send();
});

export const likeHandler = handle(async (req, res) => {
  res.status(200).json(await caseService.setLike(req.user!.id, req.params.caseId!, true));
});

export const unlikeHandler = handle(async (req, res) => {
  res.status(200).json(await caseService.setLike(req.user!.id, req.params.caseId!, false));
});

export const saveHandler = handle(async (req, res) => {
  res.status(200).json(await caseService.setSave(req.user!.id, req.params.caseId!, true));
});

export const unsaveHandler = handle(async (req, res) => {
  res.status(200).json(await caseService.setSave(req.user!.id, req.params.caseId!, false));
});

export const addCommentHandler = handle(async (req, res) => {
  const { body } = commentBodySchema.parse(req.body);
  res.status(201).json(await caseService.addComment(req.user!.id, req.params.caseId!, body));
});

export const listCommentsHandler = handle(async (req, res) => {
  const query = feedQuerySchema.pick({ cursor: true, limit: true }).parse(req.query);
  res.status(200).json(await caseService.getComments(req.user!.id, req.params.caseId!, query));
});

export const savedCasesHandler = handle(async (req, res) => {
  const query = feedQuerySchema.pick({ cursor: true, limit: true }).parse(req.query);
  res.status(200).json(await caseService.getSavedCases(req.user!.id, query));
});

export const generateCaseDraftHandler: Handler = async (req, res, next) => {
  try {
    const input = generateCaseDraftSchema.parse(req.body);
    res.status(200).json(await generateCaseDraft(req.user!.id, input));
  } catch (error) {
    if (error instanceof AiDraftNotConfiguredError) {
      return next(new HttpError("AI servisi yapılandırılmamış", 503));
    }
    next(error);
  }
};
