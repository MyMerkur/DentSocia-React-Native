import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { listHandler, removeHandler, saveHandler } from "../controllers/savedAnnouncement.controller";

export const savedAnnouncementRouter = Router();
savedAnnouncementRouter.use(requireAuth);
savedAnnouncementRouter.get("/announcements/saved", listHandler);
savedAnnouncementRouter.put("/announcements/:announcementId/saved", saveHandler);
savedAnnouncementRouter.delete("/announcements/:announcementId/saved", removeHandler);
