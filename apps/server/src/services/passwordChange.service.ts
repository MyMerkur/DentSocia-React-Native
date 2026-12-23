import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { PasswordChangeCodeModel } from "../models/PasswordChangeCode";
import { findUserById } from "../repositories/user.repository";
import { revokeAllForUser } from "../repositories/refreshToken.repository";
import { sendEmail, EmailNotConfiguredError } from "./email.service";
import { issueSession } from "./auth.service";
import { sha256Hex } from "../utils/hash";
import { HttpError } from "../utils/httpError";
import { logger } from "../utils/logger";
import { env } from "../config/env";

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const SALT_ROUNDS = 12;

export async function requestPasswordChangeCode(userId: string): Promise<{ expiresInSeconds: number }> {
  const user = await findUserById(userId);
  if (!user) throw new HttpError("Kullanıcı bulunamadı", 404);

  const existing = await PasswordChangeCodeModel.findOne({ userId: user._id });
  if (existing && Date.now() - existing.updatedAt.getTime() < RESEND_COOLDOWN_MS) {
    throw new HttpError("Yeni kod için lütfen bir dakika bekleyin", 429);
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await PasswordChangeCodeModel.findOneAndUpdate(
    { userId: user._id },
    { codeHash: sha256Hex(`${user._id}:${code}`), attempts: 0, expiresAt: new Date(Date.now() + CODE_TTL_MS) },
    { upsert: true, new: true },
  );

  try {
    await sendEmail({
      to: user.email,
      subject: "DENTSOCIA şifre değiştirme kodu",
      text: `Şifrenizi değiştirmek için doğrulama kodunuz: ${code}\nKod 10 dakika geçerlidir. Bu işlemi siz başlatmadıysanız bu e-postayı yok sayın.`,
    });
  } catch (error) {
    if (error instanceof EmailNotConfiguredError) {
      if (env.NODE_ENV === "production" || env.NODE_ENV === "staging") {
        await PasswordChangeCodeModel.deleteOne({ userId: user._id });
        throw new HttpError("E-posta servisi şu an kullanılamıyor", 503);
      }
      // Yerel geliştirme: e-posta servisi yokken kod yalnızca sunucu günlüğüne yazılır.
      logger.info("passwordChange.code.devOnly", { userId: userId, code });
    } else {
      await PasswordChangeCodeModel.deleteOne({ userId: user._id });
      logger.error("passwordChange.email.failed", { userId, error: error instanceof Error ? error.message : String(error) });
      throw new HttpError("Kod e-postayla gönderilemedi", 502);
    }
  }

  return { expiresInSeconds: CODE_TTL_MS / 1000 };
}

export async function confirmPasswordChange(userId: string, code: string, newPassword: string) {
  const user = await findUserById(userId);
  if (!user) throw new HttpError("Kullanıcı bulunamadı", 404);

  const record = await PasswordChangeCodeModel.findOne({ userId: user._id });
  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw new HttpError("Kodun süresi dolmuş, yeni kod isteyin", 400);
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    await PasswordChangeCodeModel.deleteOne({ _id: record._id });
    throw new HttpError("Çok fazla hatalı deneme, yeni kod isteyin", 429);
  }
  if (record.codeHash !== sha256Hex(`${user._id}:${code}`)) {
    record.attempts += 1;
    await record.save();
    throw new HttpError("Doğrulama kodu hatalı", 400);
  }
  if (await bcrypt.compare(newPassword, user.passwordHash)) {
    throw new HttpError("Yeni şifre mevcut şifreyle aynı olamaz", 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.failedLoginAttempts = 0;
  user.lockedUntil = null;
  await user.save();
  await PasswordChangeCodeModel.deleteOne({ _id: record._id });
  // Diğer cihazlardaki oturumlar kapanır; bu cihaza yeni oturum verilir.
  await revokeAllForUser(user._id);
  logger.info("passwordChange.success", { userId });

  return issueSession(user);
}
