import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middlewares/auth";
import { APPLICATION_STATUSES } from "../models/Application";
import { getClinicOverview, listClinicApplicants, listSeekers } from "../services/clinic.service";

export const clinicRouter = Router();

clinicRouter.use(requireAuth);
clinicRouter.get("/clinic/overview", async (req, res, next) => {
  try {
    res.status(200).json(await getClinicOverview((req as unknown as { user: { id: string } }).user.id));
  } catch (error) {
    next(error);
  }
});
clinicRouter.get("/clinic/applicants", async (req, res, next) => {
  try {
    const { status } = z.object({ status: z.enum(APPLICATION_STATUSES).optional() }).parse(req.query);
    const applicants = await listClinicApplicants((req as unknown as { user: { id: string } }).user.id, status);
    res.status(200).json({ applicants });
  } catch (error) {
    next(error);
  }
});
clinicRouter.get("/clinic/seekers", async (req, res, next) => {
  try {
    const { city } = z.object({ city: z.string().max(60).optional() }).parse(req.query);
    res.status(200).json({ seekers: await listSeekers((req as unknown as { user: { id: string } }).user.id, city) });
  } catch (error) {
    next(error);
  }
});
