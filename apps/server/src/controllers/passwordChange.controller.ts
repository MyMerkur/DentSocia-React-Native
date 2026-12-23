import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth";
import { z } from "zod";
import { passwordPolicy } from "../validators/auth.validator";
import { confirmPasswordChange, requestPasswordChangeCode } from "../services/passwordChange.service";

const confirmSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Kod 6 haneli olmalı"),
  newPassword: passwordPolicy,
});

export async function requestPasswordChangeCodeHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.status(200).json(await requestPasswordChangeCode(req.user!.id));
  } catch (error) {
    next(error);
  }
}

export async function confirmPasswordChangeHandler(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { code, newPassword } = confirmSchema.parse(req.body);
    res.status(200).json(await confirmPasswordChange(req.user!.id, code, newPassword));
  } catch (error) {
    next(error);
  }
}
