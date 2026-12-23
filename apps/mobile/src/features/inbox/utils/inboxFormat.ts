// Mesajlaşma ekranlarının biçimleme ve zaman dilimi yardımcıları (saf fonksiyonlar → birim test edilebilir).

// Bugünse saat (09:12), bu hafta içindeyse gün kısaltması, değilse tarih — Figma O7 sağ üst zaman.
export function formatThreadTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  }
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (diffDays < 7) {
    return date.toLocaleDateString("tr-TR", { weekday: "short" });
  }
  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

export function formatBubbleTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function safeFormat(date: Date, options: Intl.DateTimeFormatOptions, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat("tr-TR", { ...options, ...(timeZone ? { timeZone } : {}) }).format(date);
  } catch {
    // Cihaz bu saat dilimini bilmiyorsa yerel saate düş.
    return new Intl.DateTimeFormat("tr-TR", options).format(date);
  }
}

// "Perşembe, 24 Aralık · 14:00" — davetin kendi saat diliminde (timezone-aware) gösterilir.
export function formatInviteWhen(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  const day = safeFormat(date, { weekday: "long", day: "numeric", month: "long" }, timeZone);
  const time = safeFormat(date, { hour: "2-digit", minute: "2-digit", hour12: false }, timeZone);
  return `${day} · ${time}`;
}

export const INTERVIEW_FORMAT_LABELS = { in_person: "Yüz yüze", online: "Online", phone: "Telefon" } as const;

export const SLOT_TIMES = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"] as const;

export interface SlotDay {
  offset: number;
  date: Date;
  label: string;
}

// Yarından itibaren `count` gün (görüşme zamanı gelecekte olmalı).
export function buildSlotDays(count = 14, from: Date = new Date()): SlotDay[] {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + index + 1);
    return { offset: index, date, label: date.toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "short" }) };
  });
}

// Seçilen gün + "HH:mm" → cihazın yerel saatindeki an (ISO'ya çevrilince saat dilimi bilgisi korunur).
export function buildSlotDate(day: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours ?? 0, minutes ?? 0, 0, 0);
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Istanbul";
  } catch {
    return "Europe/Istanbul";
  }
}
