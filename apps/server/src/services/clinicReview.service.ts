import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { findUserById } from "../repositories/user.repository";
import { upsertReview, listByOrg } from "../repositories/clinicReview.repository";
import { resolveUserSummary, type UserSummarySource } from "../utils/userSummary";
import { HttpError } from "../utils/httpError";
import { EmploymentReviewModel } from "../models/EmploymentReview";
import { Types } from "mongoose";

async function requireOrg(orgId: string) {
  const org = await findUserById(orgId);
  if (!org || !(EMPLOYER_ROLES as readonly string[]).includes(org.role)) {
    throw new HttpError("Kurumsal profil bulunamadı", 404);
  }
  return org;
}

export async function rateOrg(authorId: string, orgId: string, rating: number, comment: string) {
  await requireOrg(orgId);
  if (authorId === orgId) {
    throw new HttpError("Kendi kurumunuzu değerlendiremezsiniz", 400);
  }

  const review = await upsertReview({ orgId, authorId, rating, comment });
  return { id: review._id.toString(), rating: review.rating, comment: review.comment, createdAt: review.createdAt };
}

export async function getOrgRatingSummary(orgId: string) {
  const [reviews, hireReviews] = await Promise.all([
    listByOrg(orgId),
    EmploymentReviewModel.find({ employerId: new Types.ObjectId(orgId), status: "approved" }),
  ]);
  const ratings = [...reviews.map(review => review.rating), ...hireReviews.map(review => review.rating)];
  if (ratings.length === 0) {
    return { average: 0, count: 0 };
  }
  const total = ratings.reduce((sum, rating) => sum + rating, 0);
  return { average: Math.round((total / ratings.length) * 10) / 10, count: ratings.length };
}

export async function listOrgReviews(orgId: string) {
  const [reviews, employmentReviews] = await Promise.all([
    listByOrg(orgId),
    EmploymentReviewModel.find({ employerId: new Types.ObjectId(orgId), status: "approved" })
      .sort({ createdAt: -1 })
      .populate("candidateId", "email showcase.displayName showcase.avatarKey"),
  ]);
  const clinic = await Promise.all(
    reviews.map(async (review) => {
      const author = await resolveUserSummary(review.authorId as unknown as UserSummarySource);
      return {
        id: review._id.toString(),
        rating: review.rating,
        comment: review.comment,
        author,
        createdAt: review.createdAt,
      };
    }),
  );
  const hiring = await Promise.all(employmentReviews.map(async review => ({
    id: review._id.toString(),
    rating: review.rating,
    comment: review.comment,
    author: await resolveUserSummary(review.candidateId as unknown as UserSummarySource),
    createdAt: review.createdAt,
  })));
  return [...clinic, ...hiring].sort((a,b)=>new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
}
