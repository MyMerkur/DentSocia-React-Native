import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { messageRateLimiter } from "../middlewares/rateLimiter";
import {
  startThreadHandler,
  listThreadsHandler,
  getThreadHandler,
  listMessagesHandler,
  sendMessageHandler,
  getUnreadThreadCountHandler,
  markThreadReadHandler,
  sendInterviewInviteHandler,
  respondToInterviewInviteHandler,
} from "../controllers/inbox.controller";

export const inboxRouter = Router();

inboxRouter.use(requireAuth);
inboxRouter.get("/inbox/unread-count", getUnreadThreadCountHandler);
inboxRouter.post("/inbox/threads", startThreadHandler);
inboxRouter.get("/inbox/threads", listThreadsHandler);
inboxRouter.get("/inbox/threads/:threadId", getThreadHandler);
inboxRouter.get("/inbox/threads/:threadId/messages", listMessagesHandler);
inboxRouter.post("/inbox/threads/:threadId/messages", messageRateLimiter, sendMessageHandler);
inboxRouter.post("/inbox/threads/:threadId/read", markThreadReadHandler);
inboxRouter.post("/inbox/threads/:threadId/interview-invites", messageRateLimiter, sendInterviewInviteHandler);
inboxRouter.post("/inbox/messages/:messageId/interview-response", messageRateLimiter, respondToInterviewInviteHandler);
