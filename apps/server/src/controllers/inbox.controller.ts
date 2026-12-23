import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import { startThreadSchema, sendMessageSchema, sendInterviewInviteSchema, interviewResponseSchema, cursorQuerySchema } from "../validators/inbox.validator";
import * as inboxService from "../services/inbox.service";

export async function startThreadHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = startThreadSchema.parse(req.body);
    const context = input.contextType ? { type: input.contextType, id: input.contextId } : undefined;
    const result = await inboxService.startOrGetThread(req.user!.id, input.targetUserId, context);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listThreadsHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { cursor } = cursorQuerySchema.parse(req.query);
    const result = await inboxService.listThreads(req.user!.id, cursor);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getThreadHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await inboxService.getThread(req.user!.id, req.params.threadId!));
  } catch (error) {
    next(error);
  }
}

export async function listMessagesHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { cursor } = cursorQuerySchema.parse(req.query);
    const result = await inboxService.listMessages(req.user!.id, req.params.threadId!, cursor);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function sendMessageHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = sendMessageSchema.parse(req.body);
    const { message, created } = await inboxService.sendMessage(req.user!.id, req.params.threadId!, input);
    res.status(created ? 201 : 200).json(message);
  } catch (error) {
    next(error);
  }
}

export async function markThreadReadHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await inboxService.markThreadRead(req.user!.id, req.params.threadId!));
  } catch (error) {
    next(error);
  }
}

export async function sendInterviewInviteHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = sendInterviewInviteSchema.parse(req.body);
    const { message, created } = await inboxService.sendInterviewInvite(req.user!.id, req.params.threadId!, input);
    res.status(created ? 201 : 200).json(message);
  } catch (error) {
    next(error);
  }
}

export async function respondToInterviewInviteHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = interviewResponseSchema.parse(req.body);
    res.status(200).json(await inboxService.respondToInterviewInvite(req.user!.id, req.params.messageId!, input));
  } catch (error) {
    next(error);
  }
}

export async function getUnreadThreadCountHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await inboxService.getUnreadThreadCount(req.user!.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
