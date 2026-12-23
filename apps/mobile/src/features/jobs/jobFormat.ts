import type { JobItem } from "../../services/jobApi";

// Figma'daki satır avatarları isme göre farklı renkte (mercan, lacivert, sarı, yeşil, siyah).
const AVATAR_COLORS = ["#F26B55", "#1F3A93", "#F5C518", "#16A89A", "#111827"];

export function avatarColor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[hash]!;
}

const DAY_SHORT: Record<string, string> = {
  Pazartesi: "Pzt",
  Salı: "Sal",
  Çarşamba: "Çar",
  Perşembe: "Per",
  Cuma: "Cum",
  Cumartesi: "Cmt",
  Pazar: "Paz",
};

export function shortDays(days: string[]): string {
  return days.map((day) => DAY_SHORT[day] ?? day).join(", ");
}

function thousands(value: number): string {
  return value.toLocaleString("tr-TR");
}

// "25.000–35.000 TL net" — Figma H4 Maaş satırı.
export function formatSalary(job: Pick<JobItem, "salaryMin" | "salaryMax" | "salaryType">): string | null {
  const { salaryMin, salaryMax, salaryType } = job;
  if (salaryMin == null && salaryMax == null) return null;
  const range = salaryMin != null && salaryMax != null ? `${thousands(salaryMin)}–${thousands(salaryMax)}` : thousands((salaryMin ?? salaryMax)!);
  return `${range} TL${salaryType ? ` ${salaryType}` : ""}`;
}

// "Sabit + %20 prim" — Figma H4 Ödeme satırı.
export function formatPayment(job: Pick<JobItem, "paymentModel" | "premiumPercentage">): string {
  const model = job.paymentModel ?? "";
  return job.premiumPercentage != null ? `${model} · %${job.premiumPercentage}` : model;
}

// Liste satırındaki yeşil özet: "Şeffaf · 25–35 bin TL net" / "Şeffaf · ciro primi %30".
export function transparentSummary(job: JobItem): string | null {
  if (!job.isTransparent) return null;
  if (job.salaryMin != null && job.salaryMax != null) {
    const min = Math.round(job.salaryMin / 1000);
    const max = Math.round(job.salaryMax / 1000);
    return `Şeffaf · ${min}–${max} bin TL${job.salaryType ? ` ${job.salaryType}` : ""}`;
  }
  if (job.paymentModel) {
    const model = job.paymentModel.toLowerCase();
    return `Şeffaf · ${model}${job.premiumPercentage != null ? ` %${job.premiumPercentage}` : ""}`;
  }
  return "Şeffaf ilan";
}
