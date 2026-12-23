import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarPlus, ChevronRight, Hourglass } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { extendJob } from "../../../services/jobApi";
import { useTheme } from "../../../store/useThemeStore";
import { useInboxStore } from "../../../store/useInboxStore";
import { TopWash } from "../../../components/TopWash";
import { Skeleton } from "../../../components/Skeleton";
import { Avatar } from "../../../components/Avatar";
import { NotificationsHeaderButton } from "../../notifications/components/NotificationsHeaderButton";
import { getClinicOverview, type ClinicOverview } from "../../../services/clinicApi";
import { relativeTime } from "../../cases/relativeTime";
import { ClinicWeeklyModal } from "../components/ClinicWeeklyModal";

function todayLabel(): string {
  return new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" }).toLocaleUpperCase("tr-TR");
}

// Figma K1 · Klinik "Bugün" — yeni başvuru / yeni mesaj / ilan kapanışı, yanıt bekleyen başvurular.
export function ClinicTodayScreen() {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<{ navigate: (name: string, params?: object) => void }>();
  const [overview, setOverview] = useState<ClinicOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [weeklyVisible, setWeeklyVisible] = useState(false);
  // Okunmamış sohbet sayısı: rozetle aynı canlı kaynak (store).
  const unreadThreads = useInboxStore((state) => state.unreadThreads);

  const load = useCallback(async () => {
    setError(null);
    try {
      setOverview(await getClinicOverview());
    } catch (err) {
      setError(getApiErrorMessage(err, "Özet yüklenemedi"));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = overview
    ? [
        { value: overview.pendingApplications, label: "yeni\nbaşvuru" },
        { value: unreadThreads, label: "yeni\nmesaj" },
        { value: overview.daysUntilNearestClose ?? "–", label: "gün sonra ilan\nkapanıyor" },
      ]
    : [];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TopWash />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: tabInset }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={styles.titleRow}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>{todayLabel()}</Text>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Bugün</Text>
          </View>
          <NotificationsHeaderButton />
        </View>

        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        {!overview && !error ? <Skeleton height={180} radius={16} /> : null}

        {overview ? (
          <>
            <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
              {stats.map((stat, index) => (
                <View key={stat.label} style={[styles.stat, index > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border }]}>
                  <Text style={[styles.statValue, { color: colors.textPrimary }]}>{stat.value}</Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
                </View>
              ))}
            </View>

            {overview.expiringJobs.map((job) => (
              <View key={job.id} style={[styles.waiting, { backgroundColor: colors.surface }]}>
                <View style={[styles.waitingIcon, { backgroundColor: colors.iceBg }]}>
                  <CalendarPlus size={18} color={colors.accentBlue} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>{job.title}</Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{job.daysLeft} gün içinde kapanacak</Text>
                </View>
                <Pressable
                  onPress={() =>
                    extendJob(job.id)
                      .then(() => load())
                      .catch((err) => setError(getApiErrorMessage(err, "İlan uzatılamadı")))
                  }
                  accessibilityRole="button"
                >
                  <Text style={[styles.link, { color: colors.accentBlue }]}>Ek gün</Text>
                </Pressable>
              </View>
            ))}

            {overview.pendingApplications > 0 ? (
              <Pressable onPress={() => navigation.navigate("Flow")} style={[styles.waiting, { backgroundColor: colors.surface }]} accessibilityRole="button">
                <View style={[styles.waitingIcon, { backgroundColor: colors.iceBg }]}>
                  <Hourglass size={18} color={colors.accentBlue} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{overview.pendingApplications} başvuru yanıt bekliyor</Text>
                  {overview.oldestPendingDays !== null ? (
                    <Text style={[styles.rowSub, { color: colors.textSecondary }]}>En eskisi {overview.oldestPendingDays} gün önce geldi</Text>
                  ) : null}
                </View>
                <ChevronRight size={16} color={colors.textTertiary} />
              </Pressable>
            ) : null}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Yeni başvurular</Text>
              <Pressable onPress={() => navigation.navigate("Flow")} accessibilityRole="button">
                <Text style={[styles.link, { color: colors.accentBlue }]}>Tümü</Text>
              </Pressable>
            </View>
            <View style={[styles.listCard, { backgroundColor: colors.surface }]}>
              {overview.recentApplicants.length === 0 ? (
                <Text style={[styles.empty, { color: colors.textSecondary }]}>Yanıt bekleyen başvuru yok.</Text>
              ) : (
                overview.recentApplicants.map((item, index, arr) => (
                  <Pressable
                    key={item.id}
                    onPress={() => navigation.navigate("Flow")}
                    style={[styles.row, index < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
                    accessibilityRole="button"
                  >
                    <Avatar name={item.applicant.displayName} imageUrl={item.applicant.avatarUrl} size="sm" />
                    <View style={styles.flex}>
                      <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.applicant.displayName}</Text>
                      <Text style={[styles.rowSub, { color: colors.textSecondary }]} numberOfLines={1}>
                        {item.jobTitle} · {relativeTime(item.createdAt)}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </View>

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>İlanlarım</Text>
              <Pressable onPress={() => navigation.navigate("Jobs")} accessibilityRole="button">
                <Text style={[styles.link, { color: colors.accentBlue }]}>{overview.openJobCount} açık</Text>
              </Pressable>
            </View>
            <Pressable onPress={() => setWeeklyVisible(true)} style={[styles.waiting, { backgroundColor: colors.iceBg }]} accessibilityRole="button">
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Haftalık özetin hazır</Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                  Geçen hafta {overview.week.applications} başvuru, {overview.week.accepted} kabul
                </Text>
              </View>
              <Text style={[styles.link, { color: colors.accentBlue }]}>Gör</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
      <ClinicWeeklyModal visible={weeklyVisible} onClose={() => setWeeklyVisible(false)} overview={overview} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.md },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: spacing.md },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  title: { fontSize: 32, fontWeight: "800" },
  error: { textAlign: "center", marginTop: spacing.md },
  statCard: { flexDirection: "row", borderRadius: 16, paddingVertical: 14 },
  stat: { flex: 1, paddingHorizontal: 14 },
  statValue: { fontSize: 28, fontWeight: "800" },
  statLabel: { fontSize: 11, marginTop: 2, lineHeight: 14 },
  waiting: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 14, marginTop: spacing.sm },
  waitingIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 20, fontWeight: "800" },
  link: { fontSize: 13, fontWeight: "700" },
  listCard: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rowTitle: { fontSize: 14, fontWeight: "700" },
  rowSub: { fontSize: 12, marginTop: 2 },
  empty: { fontSize: 13, paddingVertical: 16 },
});
