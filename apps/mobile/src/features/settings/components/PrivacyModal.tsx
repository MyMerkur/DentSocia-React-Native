import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { updateCareer, type UserProfile } from "../../../services/profileApi";
import { SettingsScaffold } from "./SettingsScaffold";

interface PrivacyModalProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile;
  onUpdated: (profile: UserProfile) => void;
}

// Figma O13 · Gizlilik ve görünürlük — sunucudaki gerçek iki alan: gizli iş arama modu ve vakaların klinik görünümünde gösterilmesi.
export function PrivacyModal({ visible, onClose, profile, onUpdated }: PrivacyModalProps) {
  const { colors } = useTheme();
  const [error, setError] = useState<string | null>(null);

  async function toggle(patch: { hiddenSearch?: boolean; showCases?: boolean }) {
    setError(null);
    try {
      onUpdated(await updateCareer(patch));
    } catch (err) {
      setError(getApiErrorMessage(err, "Ayar kaydedilemedi"));
    }
  }

  const rows = [
    { key: "hiddenSearch" as const, label: "Gizli iş arama modu", hint: "Açıkken klinikler seni iş arayanlar listesinde görmez.", value: profile.career.hiddenSearch },
    { key: "showCases" as const, label: "Vakalarımı kliniklere göster", hint: "İş arıyorum ilanında vakaların görünür.", value: profile.career.showCases },
  ];

  return (
    <SettingsScaffold visible={visible} title="Gizlilik ve görünürlük" onClose={onClose}>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {rows.map((row, index) => (
          <View key={row.key} style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <View style={styles.flex}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>{row.label}</Text>
              <Text style={[styles.hint, { color: colors.textSecondary }]}>{row.hint}</Text>
            </View>
            <Switch value={row.value} onValueChange={(value) => toggle({ [row.key]: value })} trackColor={{ true: colors.accentBlue }} />
          </View>
        ))}
      </View>
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: spacing.sm },
  flex: { flex: 1 },
  label: { fontSize: 14, fontWeight: "600" },
  hint: { fontSize: 11, marginTop: 2, lineHeight: 15 },
  error: { textAlign: "center", marginBottom: spacing.sm },
});
