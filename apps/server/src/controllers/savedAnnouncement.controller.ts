import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import * as service from "../services/savedAnnouncement.service";

export async function listHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) { try { res.status(200).json({ announcements: await service.list(req.user!.id) }); } catch (error) { next(error); } }
export async function saveHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) { try { res.status(200).json(await service.save(req.user!.id, req.params.announcementId!)); } catch (error) { next(error); } }
export async function removeHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) { try { res.status(200).json(await service.remove(req.user!.id, req.params.announcementId!)); } catch (error) { next(error); } }
