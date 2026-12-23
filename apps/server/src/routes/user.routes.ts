import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import {
  meHandler,
  updateShowcaseHandler,
  updateCareerHandler,
  avatarUploadUrlHandler,
  updateAffiliationHandler,
  requestAffiliationHandler,
  listMyAffiliationRequestsHandler,
  deleteAccountHandler,
  getNotificationPrefsHandler,
  updateNotificationPrefsHandler,
} from "../controllers/user.controller";
import { requestPasswordChangeCodeHandler, confirmPasswordChangeHandler } from "../controllers/passwordChange.controller";
import { authRateLimiter } from "../middlewares/rateLimiter";

export const userRouter = Router();

userRouter.use(requireAuth);
userRouter.get("/users/me", meHandler);
userRouter.patch("/users/me/showcase", updateShowcaseHandler);
userRouter.patch("/users/me/career", updateCareerHandler);
userRouter.post("/users/me/avatar-upload-url", avatarUploadUrlHandler);
userRouter.patch("/users/me/affiliation", updateAffiliationHandler);
userRouter.post("/users/me/affiliation-requests", requestAffiliationHandler);
userRouter.get("/users/me/affiliation-requests", listMyAffiliationRequestsHandler);
userRouter.delete("/users/me", deleteAccountHandler);
userRouter.get("/users/me/notification-preferences", getNotificationPrefsHandler);
userRouter.patch("/users/me/notification-preferences", updateNotificationPrefsHandler);
userRouter.post("/users/me/password/request-code", authRateLimiter, requestPasswordChangeCodeHandler);
userRouter.post("/users/me/password/confirm", authRateLimiter, confirmPasswordChangeHandler);
