import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { TopWash } from "../../../components/TopWash";
import { Skeleton } from "../../../components/Skeleton";
import { getWeeklyDigest, type WeeklyDigest } from "../../../services/digestApi";

interface WeeklyDigestModalProps {
  visible: boolean;
  onClose: () => void;
}

function periodLabel(digest: WeeklyDigest): string {
  const format = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
  return `${format(digest.periodStart)} – ${format(digest.periodEnd)}`.toLocaleUpperCase("tr-TR");
}

// Figma H2b · Haftalık özet — son 7 gün: vaka/profil görüntüleme, yeni ilan, en çok bakılan vaka,
// etiket ilerlemesi ve "bu hafta bir vaka ekle" önerisi.
export function WeeklyDigestModal({ visible, onClose }: WeeklyDigestModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [digest, setDigest] = useState<WeeklyDigest | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    getWeeklyDigest()
      .then(setDigest)
      .catch((err) => setError(getApiErrorMessage(err, "Özet yüklenemedi")));
  }, [visible]);

  const busier = digest ? digest.caseViews > digest.previousCaseViews : false;
  const stats = digest
    ? [
        { value: digest.caseViews, label: "vaka\ngörüntüleme" },
        { value: digest.profileViews, label: "profil\ngörüntüleme" },
        { value: digest.newJobs, label: "yeni uyan ilan" },
      ]
    : [];

  return (
    <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <TopWash height={360} opacity={0.3} />
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xl }]}>
          <View style={styles.header}>
            <Pressable onPress={onClose} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Geri">
              <ChevronLeft size={20} color={colors.textPrimary} />
            </Pressable>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Haftalık özet</Text>
            <View style={styles.round} />
          </View>

          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
          {!digest && !error ? <Skeleton height={200} radius={16} /> : null}

          {digest ? (
            <>
              <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>{periodLabel(digest)}</Text>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Geçen hafta</Text>

              <View style={[styles.card, { backgroundColor: colors.surface }]}>
                {busier ? <Text style={[styles.cardNote, { color: colors.textSecondary }]}>Önceki haftaya göre daha hareketli</Text> : null}
                <View style={styles.statsRow}>
                  {stats.map((stat) => (
                    <View key={stat.label} style={styles.stat}>
                      <Text style={[styles.statValue, { color: colors.textPrimary }]}>{stat.value}</Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {digest.topCase ? (
                <>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>EN ÇOK BAKILAN VAKAN</Text>
                  <View style={[styles.card, styles.topCase, { backgroundColor: colors.surface }]}>
                    {digest.topCase.imageUrl ? (
                      <Image source={{ uri: digest.topCase.imageUrl }} style={styles.thumb} />
                    ) : (
                      <View style={[styles.thumb, { backgroundColor: colors.surfaceElevated }]} />
                    )}
                    <View style={styles.flex}>
                      <Text style={[styles.topTitle, { color: colors.textPrimary }]}>{digest.topCase.title}</Text>
                      <Text style={[styles.topMeta, { color: colors.textSecondary }]}>
                        {digest.topCase.views} görüntüleme · {digest.topCase.saves} kaydetme
                      </Text>
                    </View>
                  </View>
                </>
              ) : null}

              {digest.tagProgress.length > 0 ? (
                <View style={[styles.card, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Etiket ilerlemesi</Text>
                  {digest.tagProgress.map((item) => (
                    <View key={item.tag} style={styles.progressRow}>
                      <View style={styles.progressHead}>
                        <Text style={[styles.tagName, { color: colors.textPrimary }]}>#{item.tag}</Text>
                        <Text style={[styles.topMeta, { color: colors.textSecondary }]}>
                          {Math.min(item.count, item.target)} / {item.target} vaka
                        </Text>
                      </View>
                      <View style={[styles.track, { backgroundColor: colors.borderStrong }]}>
                        <View style={[styles.fill, { backgroundColor: colors.accentBlue, width: `${Math.min(100, (item.count / item.target) * 100)}%` }]} />
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={[styles.card, { backgroundColor: colors.iceBg }]}>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Bu hafta bir vaka ekle</Text>
                <Text style={[styles.topMeta, { color: colors.textSecondary }]}>
                  {digest.daysSinceLastCase === null ? "Henüz vaka paylaşmadın." : `Son vakanı ${digest.daysSinceLastCase} gün önce ekledin.`}
                </Text>
              </View>
            </>
          ) : null}
        </ScrollView>
      </View>
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.md },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  error: { textAlign: "center", marginTop: spacing.lg },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginTop: spacing.md },
  title: { fontSize: 32, fontWeight: "800", marginTop: 2, marginBottom: spacing.md },
  card: { borderRadius: 16, padding: 14, marginBottom: spacing.sm },
  cardNote: { fontSize: 11, marginBottom: spacing.sm },
  cardTitle: { fontSize: 13, fontWeight: "800", marginBottom: 4 },
  statsRow: { flexDirection: "row" },
  stat: { flex: 1 },
  statValue: { fontSize: 28, fontWeight: "800" },
  statLabel: { fontSize: 11, marginTop: 2 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginTop: spacing.sm, marginBottom: spacing.sm },
  topCase: { flexDirection: "row", alignItems: "center", gap: 12 },
  thumb: { width: 52, height: 52, borderRadius: 10 },
  flex: { flex: 1 },
  topTitle: { fontSize: 14, fontWeight: "700" },
  topMeta: { fontSize: 12, marginTop: 2 },
  progressRow: { paddingVertical: 6 },
  progressHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  tagName: { fontSize: 13, fontWeight: "700" },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
});
