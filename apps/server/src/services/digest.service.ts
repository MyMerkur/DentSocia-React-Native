import { Types } from "mongoose";
import { ViewEventModel, type ViewKind } from "../models/ViewEvent";
import { CaseModel } from "../models/Case";
import { CaseSaveModel } from "../models/CaseReaction";
import { JobModel } from "../models/Job";
import { findUserById } from "../repositories/user.repository";
import { createDownloadUrl } from "../config/storage";
import { HttpError } from "../utils/httpError";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const TAG_TARGET = 5;

// Kendi içeriğine bakan sayılmaz; hata görüntüleme kaydı asıl isteği asla bozmamalı.
export async function recordView(kind: ViewKind, targetId: string, ownerId: string, viewerId: string) {
  if (ownerId === viewerId) return;
  try {
    await ViewEventModel.updateOne(
      { kind, targetId, viewerId, day: new Date().toISOString().slice(0, 10) },
      { $setOnInsert: { ownerId } },
      { upsert: true },
    );
  } catch {
    // eşzamanlı upsert çakışması: zaten kayıtlı
  }
}

export async function getWeeklyDigest(userId: string) {
  const user = await findUserById(userId);
  if (!user) throw new HttpError("Kullanıcı bulunamadı", 404);

  const owner = new Types.ObjectId(userId);
  const periodEnd = new Date();
  const periodStart = new Date(periodEnd.getTime() - WEEK_MS);
  const previousStart = new Date(periodStart.getTime() - WEEK_MS);

  const countViews = (kind: ViewKind, from: Date, to: Date) =>
    ViewEventModel.countDocuments({ ownerId: owner, kind, createdAt: { $gte: from, $lt: to } });

  const city = user.showcase?.city?.trim();
  const jobFilter: Record<string, unknown> = { status: "open", createdAt: { $gte: periodStart }, employerId: { $ne: owner } };
  if (city) jobFilter.location = { $regex: city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };

  const [caseViews, previousCaseViews, profileViews, newJobs, myCases] = await Promise.all([
    countViews("case", periodStart, periodEnd),
    countViews("case", previousStart, periodStart),
    countViews("profile", periodStart, periodEnd),
    JobModel.countDocuments(jobFilter),
    CaseModel.find({ userId: owner, status: { $ne: "draft" } }).sort({ createdAt: -1 }),
  ]);

  // En çok bakılan vaka (son 7 gün)
  let topCase: { id: string; title: string; imageUrl: string | null; views: number; saves: number } | null = null;
  const topViews = await ViewEventModel.aggregate<{ _id: Types.ObjectId; views: number }>([
    { $match: { ownerId: owner, kind: "case", createdAt: { $gte: periodStart, $lt: periodEnd } } },
    { $group: { _id: "$targetId", views: { $sum: 1 } } },
    { $sort: { views: -1 } },
    { $limit: 1 },
  ]);
  const top = topViews[0];
  if (top) {
    const found = myCases.find((item) => item._id.equals(top._id));
    if (found) {
      const saves = await CaseSaveModel.countDocuments({ caseId: found._id });
      const first = found.images[0];
      topCase = {
        id: found._id.toString(),
        title: found.title,
        imageUrl: first ? await createDownloadUrl(first.storageKey) : null,
        views: top.views,
        saves,
      };
    }
  }

  const tagCounts = new Map<string, number>();
  for (const item of myCases) for (const tag of item.specialties) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  const tagProgress = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tag, count]) => ({ tag, count, target: TAG_TARGET }));

  const latest = myCases[0];
  return {
    periodStart,
    periodEnd,
    caseViews,
    previousCaseViews,
    profileViews,
    newJobs,
    topCase,
    tagProgress,
    daysSinceLastCase: latest ? Math.floor((periodEnd.getTime() - latest.createdAt.getTime()) / 86400000) : null,
  };
}
