import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { FileText } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing, typography } from "@dentsocia/ui-tokens";
import { getMyApplications, type ApplicationStatus, type MyApplicationItem } from "../../../services/jobApi";
import {
  getMyPendingVerifications,
  answerVerification,
  type PostHireVerificationItem,
} from "../../../services/postHireVerificationApi";
import { avatarColor } from "../jobFormat";
import { EmploymentReviewModal } from "./EmploymentReviewModal";
import { InboxModal } from "../../inbox/components/InboxModal";
import { useTheme } from "../../../store/useThemeStore";
import { Button } from "../../../components/Button";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";

// Figma H6 · Başvurularım — çipler (Tümü / Süren / Kapanan), durum hapları, yanıtsız işveren notu.
type Filter = "all" | "active" | "closed";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Tümü" },
  { key: "active", label: "Süren" },
  { key: "closed", label: "Kapanan" },
];
const SILENT_DAYS = 6;

const STATUS_PILL: Record<ApplicationStatus, { label: string; tone: "neutral" | "success" | "info" }> = {
  pending: { label: "Gönderildi", tone: "neutral" },
  accepted: { label: "Kabul edildi", tone: "success" },
  rejected: { label: "Sonuçlandı", tone: "neutral" },
};

export function MyApplicationsTab() {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const [applications, setApplications] = useState<MyApplicationItem[]>([]);
  const [verifications, setVerifications] = useState<PostHireVerificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messageTarget, setMessageTarget] = useState<{ employerId: string; jobId: string } | null>(null);
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{ id: string; orgName: string; jobTitle: string } | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async () => {
    try {
      const [items, pending] = await Promise.all([getMyApplications(), getMyPendingVerifications()]);
      setApplications(items);
      setVerifications(pending);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Başvurular yüklenemedi"));
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function handleAnswer(id: string, answer: boolean) {
    setAnsweringId(id);
    try {
      await answerVerification(id, answer);
      setVerifications((current) => current.filter((item) => item.id !== id));
    } catch {
      // sessizce yut — kullanıcı listeyi yenileyerek tekrar deneyebilir
    } finally {
      setAnsweringId(null);
    }
  }

  const visible = applications.filter((item) =>
    filter === "all" ? true : filter === "active" ? item.status === "pending" : item.status !== "pending",
  );

  // Yanıtsız kalan en eski başvuru → Figma'daki "X N gündür yanıt vermedi" notu.
  const silent = applications
    .filter((item) => item.status === "pending")
    .map((item) => ({ item, days: Math.floor((Date.now() - new Date(item.createdAt).getTime()) / 86400000) }))
    .filter(({ days }) => days >= SILENT_DAYS)
    .sort((a, b) => b.days - a.days)[0];

  if (loading) {
    return (
      <View style={styles.listWrap}>
        <Skeleton height={64} style={styles.skeleton} />
        <Skeleton height={64} style={styles.skeleton} />
        <Skeleton height={64} style={styles.skeleton} />
      </View>
    );
  }

  const pillColors = {
    neutral: { bg: colors.surfaceElevated, fg: colors.textSecondary },
    success: { bg: colors.iceBg, fg: colors.success },
    info: { bg: colors.iceBg, fg: colors.accentBlue },
  };

  return (
    <>
      <FlatList
        style={styles.listWrap}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabInset }]}
        data={visible}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accentGold} />}
        ListHeaderComponent={
          <View>
            <View style={styles.chipRow}>
              {FILTERS.map((item) => {
                const active = item.key === filter;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setFilter(item.key)}
                    style={[styles.chip, { backgroundColor: active ? colors.textPrimary : colors.surface, borderColor: colors.border }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.background : colors.textPrimary }]}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {verifications.map((verification) => (
              <View key={verification.id} style={[styles.verificationCard, { backgroundColor: colors.surface }]}>
                <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                  "{verification.jobTitle}" ilanında belirtilen şartlar gerçekleşti mi?
                </Text>
                <View style={styles.verificationButtonRow}>
                  <Button
                    label="Evet"
                    onPress={() => handleAnswer(verification.id, true)}
                    loading={answeringId === verification.id}
                    style={styles.verificationButton}
                  />
                  <Button
                    label="Hayır"
                    variant="secondary"
                    onPress={() => handleAnswer(verification.id, false)}
                    loading={answeringId === verification.id}
                    style={styles.verificationButton}
                  />
                </View>
              </View>
            ))}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.centered}>
            {error ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            ) : (
              <EmptyState icon={FileText} title="Henüz başvurun yok" description="Beğendiğin bir ilana başvurduğunda burada göreceksin." />
            )}
          </View>
        }
        ListFooterComponent={
          silent ? (
            <Text style={[styles.footnote, { color: colors.textSecondary }]}>
              {silent.item.job.employerName || "İşveren"} {silent.days} gündür yanıt vermedi. Yanıtsız kalan ilanların görünürlüğü düşer.
            </Text>
          ) : null
        }
        renderItem={({ item, index }) => {
          const pill = STATUS_PILL[item.status];
          const first = index === 0;
          const last = index === visible.length - 1;
          const name = item.job.employerName || item.job.title;
          return (
            <Pressable
              onPress={() => setMessageTarget({ employerId: item.job.employerId, jobId: item.job.id })}
              style={[
                styles.row,
                { backgroundColor: colors.surface },
                first && styles.rowFirst,
                last && styles.rowLast,
                !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${item.job.title}, işverene mesaj gönder`}
            >
              <View style={[styles.avatar, { backgroundColor: avatarColor(name) }]}>
                <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.rowBody}>
                <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.job.title}</Text>
                <Text style={[styles.rowMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {[item.job.employerName, item.job.location].filter(Boolean).join(" · ")}
                </Text>
              </View>
              <View style={styles.pillColumn}>
                <View style={[styles.pill, { backgroundColor: pillColors[pill.tone].bg }]}>
                  <Text style={[styles.pillText, { color: pillColors[pill.tone].fg }]}>{pill.label}</Text>
                </View>
                {item.status === "accepted" ? (
                  <Pressable
                    onPress={() => setReviewTarget({ id: item.id, orgName: name, jobTitle: item.job.title })}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="İşe giriş yorumu yaz"
                  >
                    <Text style={[styles.reviewLink, { color: colors.accentBlue }]}>Yorum yaz</Text>
                  </Pressable>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />

      <EmploymentReviewModal visible={reviewTarget !== null} onClose={() => setReviewTarget(null)} application={reviewTarget} />
      <InboxModal
        visible={messageTarget !== null}
        onClose={() => setMessageTarget(null)}
        startTarget={
          messageTarget
            ? { userId: messageTarget.employerId, context: { type: "job", id: messageTarget.jobId } }
            : null
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  pillColumn: { alignItems: "flex-end", gap: 6 },
  reviewLink: { fontSize: 11, fontWeight: "700" },
  listWrap: { flex: 1, paddingHorizontal: spacing.md },
  listContent: { paddingBottom: spacing.xl },
  skeleton: { marginBottom: spacing.sm },
  centered: { alignItems: "center", paddingTop: spacing.xxl },
  errorText: { fontSize: typography.sizes.md },
  chipRow: { flexDirection: "row", gap: 8, paddingBottom: spacing.sm },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  verificationCard: { borderRadius: 16, padding: 14, marginBottom: spacing.sm, gap: spacing.sm },
  verificationButtonRow: { flexDirection: "row", gap: spacing.sm },
  verificationButton: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  rowFirst: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  rowLast: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: "700" },
  rowMeta: { fontSize: 12, marginTop: 2 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: "700" },
  footnote: { fontSize: 12, lineHeight: 17, textAlign: "center", marginTop: spacing.md, paddingHorizontal: spacing.md },
});
