import { z } from "zod";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "staging", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  ATLAS_URI_DEV: z.string().min(1, "ATLAS_URI_DEV is required"),
  JWT_ACCESS_SECRET: z.string().min(1, "JWT_ACCESS_SECRET is required"),
  JWT_REFRESH_SECRET: z.string().min(1, "JWT_REFRESH_SECRET is required"),
  FIELD_ENCRYPTION_KEY: z.string().min(32, "FIELD_ENCRYPTION_KEY is required (min 32 chars)"),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .default("http://localhost:8081")
    .transform((value) => value.split(",").map((origin) => origin.trim()).filter(Boolean)),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().default(10),
  API_RATE_LIMIT_MAX: z.coerce.number().default(100),
  MESSAGE_RATE_LIMIT_MAX: z.coerce.number().default(30),
  R2_ENDPOINT: z.string().default(""),
  R2_ACCESS_KEY: z.string().default(""),
  R2_SECRET_KEY: z.string().default(""),
  R2_BUCKET: z.string().default(""),
  ANTHROPIC_API_KEY: z.string().default(""),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.string().default(""),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  SMTP_FROM: z.string().default(""),
  IYZICO_API_KEY: z.string().default(""),
  IYZICO_SECRET_KEY: z.string().default(""),
  IYZICO_BASE_URL: z.string().default("https://sandbox-api.iyzipay.com"),
  IYZICO_MERCHANT_ID: z.string().default(""),
  IYZICO_PRICING_PLAN_REFERENCE_CODE: z.string().default(""),
  IYZICO_CALLBACK_URL: z.string().default(""),
  IYZICO_CLINIC_PREMIUM_PRICING_PLAN_REFERENCE_CODE: z.string().default(""),
  IYZICO_JOB_CREDIT_PRICE: z.string().default("199.90"),
  IYZICO_JOB_CREDIT_CALLBACK_URL: z.string().default(""),
  IYZICO_HUB_MEMBERSHIP_CALLBACK_URL: z.string().default(""),
  IYZICO_DUES_CALLBACK_URL: z.string().default(""),
  IYZICO_EVENT_TICKET_CALLBACK_URL: z.string().default(""),
  IYZICO_SNIPER_CREDIT_PRICE: z.string().default("149.90"),
  IYZICO_SNIPER_CREDIT_CALLBACK_URL: z.string().default(""),
  FCM_PROJECT_ID: z.string().default(""),
  FCM_CLIENT_EMAIL: z.string().default(""),
  FCM_PRIVATE_KEY: z.string().default(""),
  PAYMENT_RATE_LIMIT_MAX: z.coerce.number().default(20),
  AI_DRAFT_RATE_LIMIT_MAX: z.coerce.number().default(10),
  INSTAGRAM_APP_ID: z.string().default(""),
  INSTAGRAM_APP_SECRET: z.string().default(""),
  INSTAGRAM_REDIRECT_URI: z.string().default(""),
  INSTAGRAM_RATE_LIMIT_MAX: z.coerce.number().default(20),
  PUBLIC_APP_BASE_URL: z.string().default(""),
  ADMIN_EMAILS: z
    .string()
    .default("")
    .transform((value) => value.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean)),
});

export const env = envSchema.parse(process.env);
