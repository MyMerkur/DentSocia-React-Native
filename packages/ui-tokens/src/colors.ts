// Approved design: white surfaces, ink typography, cobalt accents.
// Public token names are retained for compatibility; business behavior is unaffected.
const textOnAccent = "#FFFFFF"; // Legacy gold token names now map to the approved cobalt accent.

const darkColors = {
  background: "#111925",
  surface: "#172231",
  surfaceElevated: "#1D2A3D",
  surfaceTertiary: "#28364D",
  surfaceGlass: "rgba(160, 180, 255, 0.06)",
  overlay: "rgba(6, 9, 18, 0.72)",
  border: "rgba(160, 180, 255, 0.09)",
  borderSubtle: "rgba(160, 180, 255, 0.09)",
  borderStrong: "rgba(160, 180, 255, 0.17)",
  textPrimary: "#EEF3FF",
  textSecondary: "#A8B6CE",
  textTertiary: "#8191A9",

  accentGold: "#8AABFF",
  accentGoldStrong: "#AEC5FF",
  goldBg: "#202F50",
  accentGoldHover: "#AEC5FF",
  accentGoldPressed: "#648BEC",
  accentGoldDisabled: "#354D7D",

  accentBlue: "#8AABFF",
  iceBg: "rgba(127, 168, 255, 0.14)",
  accentBlueHover: "#9DBEFF",
  accentBluePressed: "#5C82D9",
  accentBlueDisabled: "rgba(127, 168, 255, 0.35)",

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
  textOnAccent: "#111925",
} as const;

const lightColors = {
  background: "#F5F6F8",
  surface: "#FFFFFF",
  surfaceElevated: "#F0F3F7",
  surfaceTertiary: "#E5EBF3",
  surfaceGlass: "rgba(20, 30, 60, 0.04)",
  overlay: "rgba(18, 24, 46, 0.45)",
  border: "#E3E8EF",
  borderSubtle: "#E3E8EF",
  borderStrong: "#CBD4DF",
  textPrimary: "#17202B",
  textSecondary: "#61707E",
  textTertiary: "#73808D",

  accentGold: "#2457EB",
  accentGoldStrong: "#3567F2",
  goldBg: "#EDF2FF",
  accentGoldHover: "#3567F2",
  accentGoldPressed: "#1D46BE",
  accentGoldDisabled: "#B5C6F5",

  accentBlue: "#2457EB",
  iceBg: "#EDF2FF",
  accentBlueHover: "#3567F2",
  accentBluePressed: "#1D46BE",
  accentBlueDisabled: "#B5C6F5",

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
