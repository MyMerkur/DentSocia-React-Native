import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { getWeeklyDigest } from "../services/digest.service";

export const digestRouter = Router();

digestRouter.use(requireAuth);
digestRouter.get("/digest/weekly", async (req, res, next) => {
  try {
    res.status(200).json(await getWeeklyDigest((req as unknown as { user: { id: string } }).user.id));
  } catch (error) {
    next(error);
  }
});
