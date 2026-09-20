// Approved preview typography. Legacy serif/mono names remain compatible aliases for Manrope.
export const typography = {
  fontFamily: "Manrope-Regular",
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
  weights: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
  },
};

export const fontFamilies = {
  regular: "Manrope-Regular",
  medium: "Manrope-Medium",
  semibold: "Manrope-SemiBold",
  bold: "Manrope-Bold",
  extrabold: "Manrope-ExtraBold",
  serifRegular: "Manrope-Regular",
  serifMedium: "Manrope-Bold",
  serifSemibold: "Manrope-Bold",
  mono: "Manrope-Regular",
  monoMedium: "Manrope-Medium",
} as const;

interface TypographyPreset {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  textTransform?: "uppercase";
}

export const typographyPresets = {
  display: {
    fontFamily: fontFamilies.serifMedium,
    fontSize: 28,
    lineHeight: 36,
  },
  h1: { fontFamily: fontFamilies.serifMedium, fontSize: 25, lineHeight: 33 },
  h2: { fontFamily: fontFamilies.serifMedium, fontSize: 17, lineHeight: 25 },
  bodyLarge: { fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fontFamilies.regular, fontSize: 13.5, lineHeight: 20 },
  bodySmall: {
    fontFamily: fontFamilies.medium,
    fontSize: 11.5,
    lineHeight: 16,
  },
  label: {
    fontFamily: fontFamilies.bold,
    fontSize: 9.75,
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  button: {
    fontFamily: fontFamilies.extrabold,
    fontSize: 12.75,
    lineHeight: 16,
  },
  meta: {
    fontFamily: fontFamilies.mono,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
} satisfies Record<string, TypographyPreset>;
