import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { requireFeature } from "../middlewares/requireFeature";
import { aiDraftRateLimiter } from "../middlewares/rateLimiter";
import {
  imageUploadUrlHandler,
  createCaseHandler,
  feedHandler,
  generateCaseDraftHandler,
  getCaseHandler,
  listDraftsHandler,
  publishDraftHandler,
  deleteCaseHandler,
  updateDraftHandler,
  likeHandler,
  unlikeHandler,
  saveHandler,
  unsaveHandler,
  addCommentHandler,
  listCommentsHandler,
  savedCasesHandler,
} from "../controllers/case.controller";

export const caseRouter = Router();

caseRouter.use(requireAuth);
// Vaka portfolyosu (yükleme + taslaklar) PRD MVP kapsamında — her zaman açık. Feed, detay, beğeni,
// kaydet ve yorum (sosyal katman) FEATURE_FLAGS.socialFeed arkasında; AI taslak ayrı flag'de.
caseRouter.post("/cases/image-upload-url", imageUploadUrlHandler);
caseRouter.post("/cases/ai-draft", requireFeature("instagramImport"), aiDraftRateLimiter, generateCaseDraftHandler);
caseRouter.post("/cases", createCaseHandler);
caseRouter.get("/cases/drafts", listDraftsHandler);
caseRouter.get("/cases/saved", requireFeature("socialFeed"), savedCasesHandler);
caseRouter.get("/cases", requireFeature("socialFeed"), feedHandler);
caseRouter.get("/cases/:caseId", requireFeature("socialFeed"), getCaseHandler);
caseRouter.put("/cases/:caseId", updateDraftHandler);
caseRouter.patch("/cases/:caseId/publish", publishDraftHandler);
caseRouter.delete("/cases/:caseId", deleteCaseHandler);
caseRouter.post("/cases/:caseId/like", requireFeature("socialFeed"), likeHandler);
caseRouter.delete("/cases/:caseId/like", requireFeature("socialFeed"), unlikeHandler);
caseRouter.post("/cases/:caseId/save", requireFeature("socialFeed"), saveHandler);
caseRouter.delete("/cases/:caseId/save", requireFeature("socialFeed"), unsaveHandler);
caseRouter.get("/cases/:caseId/comments", requireFeature("socialFeed"), listCommentsHandler);
caseRouter.post("/cases/:caseId/comments", requireFeature("socialFeed"), addCommentHandler);
