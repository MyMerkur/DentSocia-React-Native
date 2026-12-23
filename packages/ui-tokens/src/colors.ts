// DentSocia Figma palette. Existing semantic token names are intentionally kept
// so the redesign can roll through the whole app without breaking feature code.
// Replaces the v1 palette outright (rejected by the user as "sert"/"kahverengi" —
// see PR history). Existing token *names* are kept so no consuming file needs to
// change; only hex/rgba values move to the new cool-navy + gold identity, plus a
// handful of new keys for concepts v1 didn't have (surfaceTertiary, goldStrong,
// goldBg, iceBg, photoA/B). `accentGold` maps to spec's `gold`, `accentBlue` to
// `ice`, `border`/`borderSubtle` to `hairline`, `borderStrong` to `hairlineStrong`.
//
// Health/med-UX rule (spec §1.1): red is reserved for real errors/urgency — general
// "important" emphasis uses gold instead, to avoid the clinical "alarm" association
// red carries for a physician audience.
// Figma "Temel" değişkenleri (22 Aralık 2026 raporu): zemin/kart/metin/vurgu birebir; ara tonlar (elevated,
// tertiary, secondary/tertiary metin, hover/pressed) bu dört değerden türetildi.
// Vurgu üstündeki yazı temaya göre değişir: açık temada koyu mavi zemin → beyaz, koyu temada açık mavi zemin → koyu.

const darkColors = {
  background: "#000000",
  surface: "#1C1C1E",
  surfaceElevated: "#2C2C2E",
  surfaceTertiary: "#3A3A3C",
  surfaceGlass: "rgba(255, 255, 255, 0.06)",
  overlay: "rgba(6, 9, 18, 0.72)",
  border: "rgba(255, 255, 255, 0.10)",
  borderSubtle: "rgba(255, 255, 255, 0.10)",
  borderStrong: "rgba(255, 255, 255, 0.18)",
  textPrimary: "#FFFFFF",
  textSecondary: "#A1A1AA",
  textTertiary: "#6B6B73",

  accentGold: "#A3B8FF",
  accentGoldStrong: "#BCCBFF",
  goldBg: "rgba(163, 184, 255, 0.16)",
  accentGoldHover: "#BCCBFF",
  accentGoldPressed: "#7F97E6",
  accentGoldDisabled: "rgba(163, 184, 255, 0.35)",

  accentBlue: "#A3B8FF",
  iceBg: "rgba(163, 184, 255, 0.16)",
  accentBlueHover: "#BCCBFF",
  accentBluePressed: "#7F97E6",
  accentBlueDisabled: "rgba(163, 184, 255, 0.35)",

  danger: "#E27A72",
  dangerHover: "#EA9891",
  dangerPressed: "#C85950",
  success: "#6FCB9E",
  successHover: "#8AD6B2",
  successPressed: "#4FAE80",
  warning: "#F5A623",
  warningHover: "#F7B84D",
  warningPressed: "#D6900F",

  photoA: "#2C2C2E",
  photoB: "#0E0E10",
  textOnAccent: "#0C0A14",
} as const;

const lightColors = {
  background: "#FFFFFF",
  surface: "#F3F3F6",
  surfaceElevated: "#E8E8EE",
  surfaceTertiary: "#DCDCE4",
  surfaceGlass: "rgba(20, 30, 60, 0.04)",
  overlay: "rgba(18, 24, 46, 0.45)",
  border: "rgba(20, 30, 60, 0.08)",
  borderSubtle: "rgba(20, 30, 60, 0.08)",
  borderStrong: "rgba(20, 30, 60, 0.14)",
  textPrimary: "#0C0A14",
  textSecondary: "#4E4D5A",
  textTertiary: "#8A8997",

  accentGold: "#1B3A9E",
  accentGoldStrong: "#2B50C4",
  goldBg: "rgba(27, 58, 158, 0.09)",
  accentGoldHover: "#2B50C4",
  accentGoldPressed: "#122A78",
  accentGoldDisabled: "rgba(27, 58, 158, 0.35)",

  accentBlue: "#1B3A9E",
  iceBg: "rgba(27, 58, 158, 0.09)",
  accentBlueHover: "#2B50C4",
  accentBluePressed: "#122A78",
  accentBlueDisabled: "rgba(27, 58, 158, 0.35)",

  danger: "#C1433A",
  dangerHover: "#D06158",
  dangerPressed: "#9A342C",
  success: "#2F9E68",
  successHover: "#4CB37E",
  successPressed: "#217A4E",
  warning: "#F5A623",
  warningHover: "#F7B84D",
  warningPressed: "#D6900F",

  photoA: "#E4E4EB",
  photoB: "#D2D2DC",
  textOnAccent: "#FFFFFF",
} as const;

export const colorSchemes = { dark: darkColors, light: lightColors } as const;

// Widened (non-literal) shape shared by both variants — use this, not `typeof colors`,
// to type anything that accepts either scheme's palette (e.g. useTheme()'s return value).
export type ThemeColors = { [K in keyof typeof darkColors]: string };

// Static, dark-only export kept for screens not yet on useTheme() — same shape
// either variant would produce, so switching a call site over later is a no-op
// besides the import itself. NOTE: gold/ice/success/danger now differ by theme
// (unlike v1), so any style built from this static export is dark-mode-only —
// prefer useTheme().colors for anything that should react to light mode.
export const colors = darkColors;

export const gradients = {
  goldSheen: {
    angle: 135,
    stops: [darkColors.accentGold, darkColors.accentGoldStrong, darkColors.accentGoldPressed],
  },
  glass: {
    angle: 180,
    stops: ["rgba(255, 255, 255, 0.10)", "rgba(255, 255, 255, 0.02)"],
  },
} as const;

// Tints a theme color (6-digit hex only) for tag/badge/result-card backgrounds —
// e.g. withAlpha(colors.success, 0.1) for the KYC result card fill (spec §7.14).
export function withAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
