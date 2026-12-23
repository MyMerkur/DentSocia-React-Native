import { Router, raw } from "express";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { env } from "./env";

// YALNIZCA yerel geliştirme: R2 yapılandırılmamışken dosyalar diske yazılır (apps/server/.dev-storage) ve
// aynı sunucudan sunulur. Cihaz bilgisayara ağdan bağlandığı için URL'de bilgisayarın LAN adresi kullanılır.
const ROOT = path.resolve(__dirname, "../../.dev-storage");

export function isDevLocalStorageEnabled(): boolean {
  const r2 = Boolean(env.R2_ENDPOINT && env.R2_ACCESS_KEY && env.R2_SECRET_KEY && env.R2_BUCKET);
  return env.NODE_ENV === "development" && !r2;
}

function lanHost(): string {
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family === "IPv4" && !address.internal) return address.address;
    }
  }
  return "localhost";
}

export function devStorageUrl(key: string): string {
  return `http://${lanHost()}:${env.PORT}/dev-storage/${key}`;
}

function safePath(key: string): string | null {
  const target = path.resolve(ROOT, key);
  return target.startsWith(ROOT + path.sep) ? target : null;
}

export async function devReadObject(key: string): Promise<{ buffer: Buffer; contentType: string }> {
  const target = safePath(key);
  if (!target) throw new Error("Geçersiz anahtar");
  const buffer = await fs.readFile(target);
  const ext = path.extname(target).slice(1).toLowerCase();
  const contentType = ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg";
  return { buffer, contentType };
}

export async function devDeleteObject(key: string): Promise<void> {
  const target = safePath(key);
  if (target) await fs.rm(target, { force: true });
}

export const devStorageRouter = Router();

devStorageRouter.put("/dev-storage/*", raw({ type: () => true, limit: "20mb" }), async (req, res) => {
  const key = (req.params as Record<string, string>)[0] ?? "";
  const target = safePath(key);
  if (!target || !Buffer.isBuffer(req.body)) {
    res.status(400).end();
    return;
  }
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, req.body);
  res.status(200).end();
});

devStorageRouter.get("/dev-storage/*", async (req, res) => {
  try {
    const { buffer, contentType } = await devReadObject((req.params as Record<string, string>)[0] ?? "");
    res.setHeader("Content-Type", contentType);
    res.send(buffer);
  } catch {
    res.status(404).end();
  }
});
