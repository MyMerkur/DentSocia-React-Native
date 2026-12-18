// Approved design: white surfaces, ink typography, cobalt accents.
// Public token names are retained for compatibility; business behavior is unaffected.
const textOnAccent = "#FFFFFF"; // Legacy gold token names now map to the approved cobalt accent.

const darkColors = {
  background: "#0C0B12",
  surface: "#17151F",
  surfaceElevated: "#211F2B",
  surfaceTertiary: "#2D2A38",
  surfaceGlass: "rgba(160, 180, 255, 0.06)",
  overlay: "rgba(6, 9, 18, 0.72)",
  border: "rgba(215, 210, 240, 0.11)",
  borderSubtle: "rgba(215, 210, 240, 0.11)",
  borderStrong: "rgba(215, 210, 240, 0.2)",
  textPrimary: "#F5F3FA",
  textSecondary: "#B3AFBF",
  textTertiary: "#858190",

  accentGold: "#8298FF",
  accentGoldStrong: "#A8B6FF",
  goldBg: "#25263D",
  accentGoldHover: "#A8B6FF",
  accentGoldPressed: "#667BE0",
  accentGoldDisabled: "#39416B",

  accentBlue: "#8298FF",
  iceBg: "rgba(130, 152, 255, 0.13)",
  accentBlueHover: "#A8B6FF",
  accentBluePressed: "#667BE0",
  accentBlueDisabled: "rgba(130, 152, 255, 0.35)",

  danger: "#E27A72",
  dangerHover: "#EA9891",
  dangerPressed: "#C85950",
  success: "#6FCB9E",
  successHover: "#8AD6B2",
  successPressed: "#4FAE80",
  warning: "#A87722",
  warningHover: "#F7B84D",
  warningPressed: "#D6900F",

  photoA: "#283350",
  photoB: "#111726",
  textOnAccent: "#10101A",
} as const;

const lightColors = {
  background: "#F5F5FA",
  surface: "#FFFFFF",
  surfaceElevated: "#F1F0F7",
  surfaceTertiary: "#E7E5F0",
  surfaceGlass: "rgba(20, 30, 60, 0.04)",
  overlay: "rgba(18, 24, 46, 0.45)",
  border: "#E5E3ED",
  borderSubtle: "#E5E3ED",
  borderStrong: "#D3D0E0",
  textPrimary: "#171624",
  textSecondary: "#696878",
  textTertiary: "#898797",

  accentGold: "#263FAD",
  accentGoldStrong: "#3656C8",
  goldBg: "#EEF0FB",
  accentGoldHover: "#3656C8",
  accentGoldPressed: "#1C318F",
  accentGoldDisabled: "#BFC7E6",

  accentBlue: "#263FAD",
  iceBg: "#EEF0FB",
  accentBlueHover: "#3656C8",
  accentBluePressed: "#1C318F",
  accentBlueDisabled: "#BFC7E6",

  danger: "#C1433A",
  dangerHover: "#D06158",
  dangerPressed: "#9A342C",
  success: "#2F9E68",
  successHover: "#4CB37E",
  successPressed: "#217A4E",
  warning: "#A87722",
  warningHover: "#F7B84D",
  warningPressed: "#D6900F",

  photoA: "#DCE1F0",
  photoB: "#C7CEE8",
  textOnAccent,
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
    stops: [
      darkColors.accentGold,
      darkColors.accentGoldStrong,
      darkColors.accentGoldPressed,
    ],
  },
  glass: {
    angle: 180,
    stops: ["rgba(160, 180, 255, 0.10)", "rgba(160, 180, 255, 0.02)"],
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
