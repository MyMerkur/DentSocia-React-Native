import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Skeleton } from "../../../components/Skeleton";
import { getNotificationPrefs, updateNotificationPrefs, type NotificationPrefKey, type NotificationPrefs } from "../../../services/profileApi";
import { SettingsScaffold } from "./SettingsScaffold";

interface NotificationSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

interface PrefRow {
  key: NotificationPrefKey;
  label: string;
  hint: string;
}

// Figma O10 · Bildirim ayarları. messages/applications/savedSearches bugün push+e-postayı gerçekten
// yönetir; diğerleri (social, weeklyDigest, caseReminder, announcements) tercih olarak saklanır,
// ilgili bildirimler sunucuda üretilmeye başlandığında uygulanır.
const ROWS: PrefRow[] = [
  { key: "messages", label: "Mesajlar", hint: "" },
  { key: "applications", label: "Başvuru durumu", hint: "Görüntülendi, görüşme daveti" },
  { key: "savedSearches", label: "Kayıtlı arama eşleşmeleri", hint: "Günde en fazla bir özet" },
  { key: "social", label: "Beğeni, yorum ve etiketlenme", hint: "Haftalık" },
  { key: "weeklyDigest", label: "Haftalık özet", hint: "Pazartesi sabahı" },
  { key: "caseReminder", label: "Vaka hatırlatması", hint: "Cuma 18:00" },
  { key: "announcements", label: "Duyurular", hint: "Günde en fazla bir tane" },
];

export function NotificationSettingsModal({ visible, onClose }: NotificationSettingsModalProps) {
  const { colors } = useTheme();
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getNotificationPrefs()
      .then(setPrefs)
      .catch((err) => setError(getApiErrorMessage(err, "Ayarlar yüklenemedi")));
  }, []);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  async function toggle(key: NotificationPrefKey, value: boolean) {
    if (!prefs) return;
    const previous = prefs;
    setPrefs({ ...prefs, [key]: value });
    try {
      setPrefs(await updateNotificationPrefs({ [key]: value }));
    } catch (err) {
      setPrefs(previous);
      setError(getApiErrorMessage(err, "Ayar kaydedilemedi"));
    }
  }

  return (
    <SettingsScaffold visible={visible} title="Bildirim ayarları" onClose={onClose}>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      {!prefs && !error ? <Skeleton height={240} radius={16} /> : null}
      {prefs ? (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          {ROWS.map((row, index) => (
            <View key={row.key} style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
              <View style={styles.rowText}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>{row.label}</Text>
                {row.hint ? <Text style={[styles.hint, { color: colors.textSecondary }]}>{row.hint}</Text> : null}
              </View>
              <Switch value={prefs[row.key]} onValueChange={(value) => toggle(row.key, value)} trackColor={{ true: colors.accentBlue }} />
            </View>
          ))}
        </View>
      ) : null}
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 },
  rowText: { flex: 1, paddingRight: spacing.sm },
  label: { fontSize: 14, fontWeight: "600" },
  hint: { fontSize: 11, marginTop: 2 },
  error: { marginBottom: spacing.sm, textAlign: "center" },
});
