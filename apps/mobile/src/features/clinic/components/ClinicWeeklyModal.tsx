import { StyleSheet, Text, View } from "react-native";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { SettingsScaffold } from "../../settings/components/SettingsScaffold";
import type { ClinicOverview } from "../../../services/clinicApi";

interface ClinicWeeklyModalProps {
  visible: boolean;
  onClose: () => void;
  overview: ClinicOverview | null;
}

// Figma K1b · Klinik haftalık özet. Yalnızca sunucuda gerçekten ölçülen sayılar gösterilir
// (başvuru, kabul, açık ilan, iş arayan hekim sayısı, yanıt bekleyen). İş arayanların listesi Adaylar sekmesinde.
export function ClinicWeeklyModal({ visible, onClose, overview }: ClinicWeeklyModalProps) {
  const { colors } = useTheme();
  const items = overview
    ? [
        { value: overview.week.applications, label: "yeni başvuru" },
        { value: overview.week.accepted, label: "kabul edilen" },
        { value: overview.openJobCount, label: "açık ilan" },
        { value: overview.seekerCount, label: "iş arayan hekim" },
      ]
    : [];
  return (
    <SettingsScaffold visible={visible} title="Haftalık özet" onClose={onClose}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Geçen hafta</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {items.map((item) => (
          <View key={item.label} style={styles.stat}>
            <Text style={[styles.value, { color: colors.textPrimary }]}>{item.value}</Text>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{item.label}</Text>
          </View>
        ))}
      </View>
      {overview && overview.pendingApplications > 0 ? (
        <View style={[styles.card, { backgroundColor: colors.iceBg }]}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>
            {overview.pendingApplications} başvuru hâlâ yanıt bekliyor. Hızlı dönüş yapan klinikler daha çok başvuru alır.
          </Text>
        </View>
      ) : null}
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, fontWeight: "800", marginBottom: spacing.md },
  card: { flexDirection: "row", borderRadius: 16, padding: 14, marginBottom: spacing.sm },
  stat: { flex: 1 },
  value: { fontSize: 28, fontWeight: "800" },
  label: { fontSize: 12, marginTop: 2, lineHeight: 17 },
});
