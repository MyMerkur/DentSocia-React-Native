import { Appearance } from "react-native";
import { create } from "zustand";
import { colorSchemes } from "@dentsocia/ui-tokens";

type Scheme = "light" | "dark";
export type ThemePreference = "system" | "light" | "dark";

function resolveScheme(value: string | null | undefined): Scheme {
  return value === "light" ? "light" : "dark";
}

interface ThemeState {
  preference: ThemePreference;
  scheme: Scheme;
  setPreference: (preference: ThemePreference) => void;
}

// Tema tercihi (Figma O13 "Tema · Sistem") yalnızca oturum boyunca tutulur; cihazda kalıcı depolama
// kütüphanesi olmadığı için uygulama yeniden açılınca "Sistem"e döner.
export const useThemeStore = create<ThemeState>((set) => ({
  preference: "system",
  scheme: resolveScheme(Appearance.getColorScheme()),
  setPreference: (preference) =>
    set({ preference, scheme: preference === "system" ? resolveScheme(Appearance.getColorScheme()) : preference }),
}));

Appearance.addChangeListener(({ colorScheme }) => {
  if (useThemeStore.getState().preference === "system") {
    useThemeStore.setState({ scheme: resolveScheme(colorScheme) });
  }
});

export function useTheme() {
  const scheme = useThemeStore((state) => state.scheme);
  return { scheme, colors: colorSchemes[scheme] };
}
