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
  notificationPreferencesHandler,
} from "../controllers/user.controller";

export const userRouter = Router();

userRouter.use(requireAuth);
userRouter.get("/users/me", meHandler);
userRouter.patch("/users/me/showcase", updateShowcaseHandler);
userRouter.patch("/users/me/career", updateCareerHandler);
userRouter.get("/users/me/notification-preferences", notificationPreferencesHandler);
userRouter.patch("/users/me/notification-preferences", notificationPreferencesHandler);
userRouter.post("/users/me/avatar-upload-url", avatarUploadUrlHandler);
userRouter.patch("/users/me/affiliation", updateAffiliationHandler);
userRouter.post("/users/me/affiliation-requests", requestAffiliationHandler);
userRouter.get("/users/me/affiliation-requests", listMyAffiliationRequestsHandler);
userRouter.delete("/users/me", deleteAccountHandler);
