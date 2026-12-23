import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import { recordView } from "../services/digest.service";
import { getPublicProfile } from "../services/publicProfile.service";

export async function getPublicProfileHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const result = await getPublicProfile(req.params.userId!);
    await recordView("profile", req.params.userId!, req.params.userId!, req.user!.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
