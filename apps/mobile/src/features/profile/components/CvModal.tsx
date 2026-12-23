import { useEffect, useState } from "react";
import { Image, Share, StyleSheet, Switch, Text, View } from "react-native";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Button } from "../../../components/Button";
import { SettingsScaffold } from "../../settings/components/SettingsScaffold";
import { getFeed, type CaseItem } from "../../../services/caseApi";
import type { UserProfile } from "../../../services/profileApi";

interface CvModalProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile;
}

function buildCvText(profile: UserProfile, cases: CaseItem[]): string {
  const lines: string[] = [profile.showcase.displayName || profile.email];
  const subtitle = [profile.showcase.title, profile.showcase.city].filter(Boolean).join(" · ");
  if (subtitle) lines.push(subtitle);
  if (profile.career.experience.length > 0) {
    lines.push("", "TECRÜBE");
    for (const entry of profile.career.experience) {
      lines.push(`${entry.workplace} · ${entry.title} · ${entry.startYear} – ${entry.endYear ?? "bugün"}`);
    }
  }
  if (cases.length > 0) {
    lines.push("", "ÖNE ÇIKAN VAKALAR");
    for (const item of cases) lines.push(`• ${item.title}`);
  }
  return lines.join("\n");
}

// Figma H16 · CV çıktısı. Profilden derlenir; "en iyi 3 vakayı ekle" seçeneği son paylaşımları ekler.
// Not: gerçek PDF üretimi için yerel bir PDF kütüphanesi gerekir (projede yok); bu yüzden çıktı
// sistem paylaşım sayfasıyla düz metin olarak paylaşılır.
export function CvModal({ visible, onClose, profile }: CvModalProps) {
  const { colors } = useTheme();
  const [includeCases, setIncludeCases] = useState(true);
  const [cases, setCases] = useState<CaseItem[]>([]);

  useEffect(() => {
    if (!visible) return;
    getFeed(undefined, profile.id)
      .then((page) => setCases(page.cases.slice(0, 3)))
      .catch(() => setCases([]));
  }, [visible, profile.id]);

  const shown = includeCases ? cases : [];

  return (
    <SettingsScaffold visible={visible} title="CV" onClose={onClose}>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.name, { color: colors.textPrimary }]}>{profile.showcase.displayName || profile.email}</Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {[profile.showcase.title, profile.showcase.city, profile.career.experienceYears != null ? `${profile.career.experienceYears} yıl` : ""].filter(Boolean).join(" · ")}
        </Text>
        {profile.kycLevel >= 1 ? (
          <View style={[styles.badge, { backgroundColor: colors.iceBg }]}>
            <Text style={[styles.badgeText, { color: colors.accentBlue }]}>Belgeli · dentsocia</Text>
          </View>
        ) : null}

        {profile.career.experience.length > 0 ? (
          <>
            <Text style={[styles.label, { color: colors.textSecondary }]}>TECRÜBE</Text>
            {profile.career.experience.map((entry, index) => (
              <Text key={`${entry.title}-${index}`} style={[styles.line, { color: colors.textPrimary }]}>
                {entry.workplace} · {entry.title} · {entry.startYear} – {entry.endYear ?? "bugün"}
              </Text>
            ))}
          </>
        ) : null}

        {shown.length > 0 ? (
          <>
            <Text style={[styles.label, { color: colors.textSecondary }]}>ÖNE ÇIKAN VAKALAR</Text>
            <View style={styles.cases}>
              {shown.map((item) =>
                item.images[0] ? <Image key={item.id} source={{ uri: item.images[0].url }} style={styles.caseImage} /> : null,
              )}
            </View>
          </>
        ) : null}
      </View>

      <View style={[styles.card, styles.switchRow, { backgroundColor: colors.surface }]}>
        <View style={styles.flex}>
          <Text style={[styles.line, { color: colors.textPrimary }]}>En iyi 3 vakayı ekle</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>Son paylaşımların CV'ye girer</Text>
        </View>
        <Switch value={includeCases} onValueChange={setIncludeCases} trackColor={{ true: colors.accentBlue }} />
      </View>

      <Button label="Paylaş" onPress={() => Share.share({ message: buildCvText(profile, shown) })} fullWidth />
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, marginBottom: spacing.md },
  name: { fontSize: 18, fontWeight: "800" },
  meta: { fontSize: 12, marginTop: 2 },
  badge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginTop: spacing.sm },
  badgeText: { fontSize: 11, fontWeight: "700" },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginTop: spacing.md, marginBottom: 4 },
  line: { fontSize: 13, fontWeight: "600", marginTop: 2 },
  cases: { flexDirection: "row", gap: 8, marginTop: 4 },
  caseImage: { flex: 1, height: 80, borderRadius: 10 },
  switchRow: { flexDirection: "row", alignItems: "center" },
  flex: { flex: 1 },
});
