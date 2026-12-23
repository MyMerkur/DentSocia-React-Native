import rateLimit from "express-rate-limit";
import { env } from "../config/env";

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.API_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Çok fazla deneme yapıldı, lütfen daha sonra tekrar deneyin" },
});

export const paymentRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.PAYMENT_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Çok fazla ödeme isteği yapıldı, lütfen daha sonra tekrar deneyin" },
});

export const aiDraftRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.AI_DRAFT_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Çok fazla AI taslak isteği yapıldı, lütfen daha sonra tekrar deneyin" },
});

export const instagramRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.INSTAGRAM_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Çok fazla istek yapıldı, lütfen daha sonra tekrar deneyin" },
});

// Mesaj gönderimi: kullanıcı başına dakikada en fazla 30 (kimliği doğrulanmış istekler kullanıcıya göre sayılır).
export const messageRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.MESSAGE_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req as { user?: { id: string } }).user?.id ?? "anonymous",
  message: { message: "Çok hızlı mesaj gönderiyorsun, lütfen biraz bekle" },
});
