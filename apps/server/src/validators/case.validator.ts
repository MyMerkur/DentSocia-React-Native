import { z } from "zod";
import { MICRO_COMPETENCY_TAGS } from "@dentsocia/shared-constants";
import { CASE_STAGES, CASE_STATUSES } from "../models/Case";

const caseImageInputSchema = z.object({
  storageKey: z.string().min(1),
  stage: z.enum(CASE_STAGES),
});

// Yayınlanan vaka: başlık ≥3 ve en az 1 görsel. Taslak (Figma H10b) yarım kalabilir.
export const createCaseSchema = z
  .object({
    title: z.string().min(1).max(150),
    description: z.string().max(2000).optional(),
    specialties: z.array(z.enum(MICRO_COMPETENCY_TAGS)).max(8).optional(),
    images: z.array(caseImageInputSchema).max(9),
    status: z.enum(CASE_STATUSES).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.status === "draft") return;
    if (value.title.length < 3) {
      ctx.addIssue({ code: "custom", path: ["title"], message: "Başlık en az 3 karakter olmalı" });
    }
    if (value.images.length < 1) {
      ctx.addIssue({ code: "custom", path: ["images"], message: "En az 1 görsel gerekli" });
    }
  });

export const commentBodySchema = z.object({ body: z.string().trim().min(1).max(500) }).strict();

export const imageUploadUrlSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png"]),
});

export const feedQuerySchema = z.object({
  cursor: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  authorId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
});
