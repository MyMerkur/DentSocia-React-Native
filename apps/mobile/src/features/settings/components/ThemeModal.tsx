import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { useTheme, useThemeStore, type ThemePreference } from "../../../store/useThemeStore";
import { SettingsScaffold } from "./SettingsScaffold";

export const THEME_LABELS: Record<ThemePreference, string> = { system: "Sistem", light: "Açık", dark: "Koyu" };

interface ThemeModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ThemeModal({ visible, onClose }: ThemeModalProps) {
  const { colors } = useTheme();
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);
  return (
    <SettingsScaffold visible={visible} title="Tema" onClose={onClose}>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {(Object.keys(THEME_LABELS) as ThemePreference[]).map((key, index) => (
          <Pressable
            key={key}
            onPress={() => setPreference(key)}
            style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
            accessibilityRole="radio"
          >
            <Text style={[styles.label, { color: colors.textPrimary }]}>{THEME_LABELS[key]}</Text>
            {preference === key ? <Check size={18} color={colors.accentBlue} /> : null}
          </Pressable>
        ))}
      </View>
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 16 },
  label: { fontSize: 14, fontWeight: "600" },
});
