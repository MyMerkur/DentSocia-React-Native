import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight } from "lucide-react-native";
import { spacing, typography } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Skeleton } from "../../../components/Skeleton";
import { WeeklyDigestModal } from "../components/WeeklyDigestModal";
import { AnnouncementsModal } from "../../settings/components/AnnouncementsModal";
import { TopWash } from "../../../components/TopWash";
import { avatarColor } from "../../jobs/jobFormat";
import { NotificationsHeaderButton } from "../../notifications/components/NotificationsHeaderButton";
import { getAnnouncements, type AnnouncementItem } from "../../../services/announcementApi";
import { getJobs, getMyApplications, type JobItem, type MyApplicationItem } from "../../../services/jobApi";
import { useInboxStore } from "../../../store/useInboxStore";

// Figma H1 · Bugün — Hekim ana ekranı. Kendi başlığını çizer (Tab Navigator'da header kapalı):
// tarih + büyük "Bugün" + bildirim, gradient zemin, 3'lü özet kartı, uygun ilanlar, başvurularım.
const WEEKDAYS = ["PAZAR", "PAZARTESİ", "SALI", "ÇARŞAMBA", "PERŞEMBE", "CUMA", "CUMARTESİ"];
const MONTHS = ["OCAK", "ŞUBAT", "MART", "NİSAN", "MAYIS", "HAZİRAN", "TEMMUZ", "AĞUSTOS", "EYLÜL", "EKİM", "KASIM", "ARALIK"];

function todayLabel(): string {
  const now = new Date();
  return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
}

const STATUS_LABEL: Record<MyApplicationItem["status"], string> = {
  pending: "Beklemede",
  accepted: "Kabul edildi",
  rejected: "Sonuçlandı",
};

interface RowProps {
  letter: string;
  color: string;
  title: string;
  subtitle: string;
  onPress?: () => void;
  last?: boolean;
}

function ListRow({ letter, color, title, subtitle, onPress, last }: RowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
      accessibilityRole="button"
    >
      <View style={[styles.rowAvatar, { backgroundColor: color }]}>
        <Text style={styles.rowAvatarText}>{letter}</Text>
      </View>
      <View style={styles.rowBody}>
        <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>{title}</Text>
        <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>{subtitle}</Text>
      </View>
      <ChevronRight size={16} color={colors.textTertiary} />
    </Pressable>
  );
}

function SectionHeader({ title, onPress }: { title: string; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{title}</Text>
      {onPress ? (
        <Pressable onPress={onPress} hitSlop={8}>
          <Text style={[styles.sectionLink, { color: colors.accentBlue }]}>Tümü</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AnnouncementFeedScreen() {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<{ navigate: (name: "Jobs", params?: { tab: "jobs" | "applications" }) => void }>();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<MyApplicationItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const unread = useInboxStore((state) => state.unreadThreads);
  const [loading, setLoading] = useState(true);
  const [digestVisible, setDigestVisible] = useState(false);
  const [announcementsVisible, setAnnouncementsVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Bölümler birbirinden bağımsız: biri düşerse diğerleri yine de görünsün (ekran boş kalmasın).
  const load = useCallback(async () => {
    const [jobsRes, appsRes, annRes] = await Promise.allSettled([
      getJobs(),
      getMyApplications(),
      getAnnouncements(),
    ]);
    if (jobsRes.status === "fulfilled") setJobs(jobsRes.value.jobs);
    if (appsRes.status === "fulfilled") setApplications(appsRes.value);
    if (annRes.status === "fulfilled") setAnnouncements(annRes.value.announcements);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const seenCount = applications.filter((a) => a.status !== "pending").length;
  const stats = [
    { value: jobs.length, label: "yeni eşleşen\nilan" },
    { value: seenCount, label: "başvurun\ngörüldü" },
    { value: unread, label: "yeni mesaj" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TopWash />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: tabInset }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accentGold} />}
      >
        <View style={styles.titleRow}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>{todayLabel()}</Text>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Bugün</Text>
          </View>
          <NotificationsHeaderButton />
        </View>

        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          {stats.map((stat, index) => (
            <View key={stat.label} style={[styles.stat, index > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border }]}>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={() => setDigestVisible(true)} style={[styles.digestRow, { backgroundColor: colors.iceBg }]} accessibilityRole="button">
          <Text style={[styles.digestText, { color: colors.textPrimary }]}>Haftalık özetin hazır</Text>
          <Text style={[styles.digestLink, { color: colors.accentBlue }]}>Gör</Text>
        </Pressable>

        <SectionHeader title="Sana uyan ilanlar" onPress={() => navigation.navigate("Jobs")} />
        <View style={[styles.listCard, { backgroundColor: colors.surface }]}>
          {loading ? (
            <Skeleton height={140} />
          ) : jobs.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>Şimdilik sana uyan yeni ilan yok.</Text>
          ) : (
            jobs.slice(0, 3).map((job, index, arr) => (
              <ListRow
                key={job.id}
                letter={job.employer.displayName.charAt(0).toUpperCase()}
                color={avatarColor(job.employer.displayName)}
                title={job.title}
                subtitle={job.isTransparent ? `${job.location} · Şeffaf ilan` : job.location}
                onPress={() => navigation.navigate("Jobs")}
                last={index === arr.length - 1}
              />
            ))
          )}
        </View>

        <SectionHeader title="Başvurularım" onPress={() => navigation.navigate("Jobs", { tab: "applications" })} />
        <View style={[styles.listCard, { backgroundColor: colors.surface }]}>
          {loading ? (
            <Skeleton height={100} />
          ) : applications.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>Henüz başvurun yok.</Text>
          ) : (
            applications.slice(0, 3).map((app, index, arr) => (
              <ListRow
                key={app.id}
                letter={app.job.title.charAt(0).toUpperCase()}
                color={avatarColor(app.job.title)}
                title={app.job.title}
                subtitle={`${app.job.employerName ? `${app.job.employerName} · ` : ""}${STATUS_LABEL[app.status]} · ${new Date(app.createdAt).toLocaleDateString("tr-TR")}`}
                onPress={() => navigation.navigate("Jobs", { tab: "applications" })}
                last={index === arr.length - 1}
              />
            ))
          )}
        </View>

        {announcements.length > 0 ? (
          <>
            <SectionHeader title="Duyurular" onPress={() => setAnnouncementsVisible(true)} />
            <View style={[styles.listCard, { backgroundColor: colors.surface }]}>
              {announcements.slice(0, 3).map((item, index, arr) => (
                <View
                  key={item.id}
                  style={[styles.announcement, index < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
                >
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                  <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]} numberOfLines={2}>{item.body}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
      <WeeklyDigestModal visible={digestVisible} onClose={() => setDigestVisible(false)} />
      <AnnouncementsModal visible={announcementsVisible} onClose={() => setAnnouncementsVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  digestRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, marginTop: spacing.sm },
  digestText: { fontSize: 13, fontWeight: "700" },
  digestLink: { fontSize: 13, fontWeight: "700" },
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  titleRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  eyebrow: { fontSize: 11, fontWeight: typography.weights.semibold, letterSpacing: 0.8 },
  title: { fontSize: 32, lineHeight: 38, fontWeight: "800", marginTop: 2 },
  statCard: { flexDirection: "row", borderRadius: 16, paddingVertical: 14, marginTop: spacing.md },
  stat: { flex: 1, paddingHorizontal: 14 },
  statValue: { fontSize: 26, fontWeight: "800" },
  statLabel: { fontSize: 11, lineHeight: 14, marginTop: 2 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  sectionLink: { fontSize: 13, fontWeight: "700" },
  listCard: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 11, gap: 12 },
  rowAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  rowAvatarText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: "700" },
  rowSubtitle: { fontSize: 12, marginTop: 2 },
  empty: { fontSize: 13, paddingVertical: 16, textAlign: "center" },
  announcement: { paddingVertical: 11 },
});
