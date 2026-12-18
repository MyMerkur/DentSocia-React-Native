import { randomBytes } from "crypto";
import { findUserById } from "../repositories/user.repository";
import { revokeAllForUser } from "../repositories/refreshToken.repository";
import { buildAvatarStorageKey, createDownloadUrl, createUploadUrl, deleteObject } from "../config/storage";
import { hasActiveSubscription, cancelSubscription } from "./subscription.service";
import { HttpError } from "../utils/httpError";
import { env } from "../config/env";
import { logger } from "../utils/logger";
import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import type { updateCareerSchema, updateShowcaseSchema } from "../validators/user.validator";
import type { z } from "zod";

type ShowcasePatch = z.infer<typeof updateShowcaseSchema>;
type CareerPatch = z.infer<typeof updateCareerSchema>;
type NotificationPreferencesPatch = z.infer<typeof import("../validators/user.validator").notificationPreferencesSchema>;

export async function getMe(userId: string) {
  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }

  const avatarUrl = user.showcase.avatarKey ? await createDownloadUrl(user.showcase.avatarKey) : null;

  let affiliatedOrg: { id: string; displayName: string } | null = null;
  if (user.affiliatedOrgId) {
    const org = await findUserById(user.affiliatedOrgId.toString());
    if (org) {
      affiliatedOrg = { id: org._id.toString(), displayName: org.showcase.displayName || org.email };
    }
  }

  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    kycLevel: user.kycLevel,
    isAdmin: env.ADMIN_EMAILS.includes(user.email),
    showcase: {
      displayName: user.showcase.displayName,
      title: user.showcase.title,
      bio: user.showcase.bio,
      avatarUrl,
      workplace: user.showcase.workplace,
      city: user.showcase.city,
      specialties: user.showcase.specialties,
      isVerifiedOrg: (EMPLOYER_ROLES as readonly string[]).includes(user.role) && user.kycLevel >= 3,
      affiliatedOrg,
    },
    career: {
      openToWork: user.career.openToWork,
      hiddenSearch: user.career.hiddenSearch,
      desiredPositions: user.career.desiredPositions,
      experienceYears: user.career.experienceYears,
      experience: user.career.experience,
    },
  };
}

export async function updateShowcase(userId: string, patch: ShowcasePatch) {
  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }

  Object.assign(user.showcase, patch);
  await user.save();

  return getMe(userId);
}

export async function updateCareer(userId: string, patch: CareerPatch) {
  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }

  Object.assign(user.career, patch);
  await user.save();

  return getMe(userId);
}

export async function getNotificationPreferences(userId: string) {
  const user = await findUserById(userId);
  if (!user) throw new HttpError("Kullanıcı bulunamadı", 404);
  return user.notificationPreferences;
}

export async function updateNotificationPreferences(userId: string, patch: NotificationPreferencesPatch) {
  const user = await findUserById(userId);
  if (!user) throw new HttpError("Kullanıcı bulunamadı", 404);
  Object.assign(user.notificationPreferences, patch);
  await user.save();
  return user.notificationPreferences;
}

// Only leaving (orgUserId: null) goes through this endpoint — joining requires the org's
// approval via affiliationRequest.service.ts, since self-service affiliation with no approval
// let anyone claim membership of any klinik/firma/dernek (ballot-stuffing, fake team members).
export async function setAffiliation(userId: string, orgUserId: string | null) {
  if (orgUserId !== null) {
    throw new HttpError("Bir kuruma bağlanmak için önce kurumdan onay almanız gerekiyor", 400);
  }

  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }

  user.affiliatedOrgId = null;
  await user.save();

  return getMe(userId);
}

export async function requestAvatarUploadUrl(userId: string, contentType: string) {
  const storageKey = buildAvatarStorageKey(userId, contentType);
  const uploadUrl = await createUploadUrl(storageKey, contentType);
  return { uploadUrl, storageKey };
}

// KVKK/mağaza şartı — hesap silme. Hard-delete değil, anonimleştirme: 34 modelde User
// referansı var (vaka, ilan, hub post'u vb.), hard-delete referential integrity'yi bozar
// ve "hiçbir şey silinmeyecek" kuralına aykırı düşer. Girilen içerik dokunulmadan kalır,
// sadece kimlik/erişim kapatılır. KYC belgeleri bilinçli olarak silinmiyor — olası bir
// denetim kaydı olarak tutulması gerekebilir, ayrı bir hukuki/ürün kararı gerektirir.
export async function deleteAccount(userId: string): Promise<void> {
  const user = await findUserById(userId);
  if (!user || user.status === "deleted") {
    throw new HttpError("Kullanıcı bulunamadı", 404);
  }

  if (await hasActiveSubscription(userId)) {
    try {
      await cancelSubscription(userId);
    } catch (error) {
      logger.warn("account.delete.subscription_cancel_failed", { userId, error });
    }
  }

  await revokeAllForUser(user._id);

  if (user.showcase.avatarKey) {
    try {
      await deleteObject(user.showcase.avatarKey);
    } catch (error) {
      logger.warn("account.delete.avatar_delete_failed", { userId, error });
    }
  }

  user.email = `deleted-${user._id.toString()}@deleted.dentsocia.local`;
  user.passwordHash = randomBytes(32).toString("hex");
  user.affiliatedOrgId = null;
  user.showcase = {} as typeof user.showcase;
  user.career = {} as typeof user.career;
  user.billingInfo = {} as typeof user.billingInfo;
  user.status = "deleted";
  user.deletedAt = new Date();
  await user.save();

  logger.info("account.delete.success", { userId });
}
