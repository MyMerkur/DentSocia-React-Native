import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { PopPressable } from "../../../components/PopPressable";
import { Bookmark, Briefcase, Search, WifiOff } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { applyToJob, getJobs, getSavedJobs, setJobSaved, type JobItem } from "../../../services/jobApi";
import { ApplyModal } from "./ApplyModal";
import { JobDetailModal } from "./JobDetailModal";
import { OrgProfileModal } from "../../orgs/components/OrgProfileModal";
import { useTheme } from "../../../store/useThemeStore";
import { Button } from "../../../components/Button";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";
import { avatarColor, transparentSummary } from "../jobFormat";

// Figma H3 · İlan listesi — arama, çip filtreleri, "N ilan" sayacı ve tek kartta satırlar.
// Yükleniyor (iskelet) ve bağlantı hatası durumları da Figma'daki H3 varyantlarıdır.
type FilterKey = "all" | "temp" | "part" | "full" | "guest" | "transparent";

const FILTERS: { key: FilterKey; label: string; match: (job: JobItem) => boolean }[] = [
  { key: "all", label: "Tümü", match: () => true },
  { key: "temp", label: "Ek gün", match: (job) => job.workType === "Geçici (gün bazlı)" },
  { key: "part", label: "Yarı zamanlı", match: (job) => job.workType === "Yarı zamanlı" },
  { key: "full", label: "Tam zamanlı", match: (job) => job.workType === "Tam zamanlı" },
  { key: "guest", label: "Misafir hekim", match: (job) => job.workType === "Misafir hekim" },
  { key: "transparent", label: "Şeffaf", match: (job) => job.isTransparent },
];

const REQUEST_TIMEOUT_MS = 8000;

export function JobListTab() {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [detailTarget, setDetailTarget] = useState<JobItem | null>(null);
  const [applyTarget, setApplyTarget] = useState<JobItem | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [orgTarget, setOrgTarget] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    getSavedJobs()
      .then((items) => setSavedIds(new Set(items.map((item) => item.id))))
      .catch(() => undefined);
  }, []);

  async function toggleSaved(jobId: string) {
    const next = !savedIds.has(jobId);
    const apply = (value: boolean) =>
      setSavedIds((current) => {
        const copy = new Set(current);
        if (value) copy.add(jobId);
        else copy.delete(jobId);
        return copy;
      });
    apply(next);
    try {
      await setJobSaved(jobId, next);
    } catch {
      apply(!next);
    }
  }

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await Promise.race([
        getJobs(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("İlan isteği zaman aşımına uğradı")), REQUEST_TIMEOUT_MS)),
      ]);
      setJobs(page.jobs);
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(getApiErrorMessage(err, "İlanlar yüklenemedi"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const page = await getJobs();
      setJobs(page.jobs);
      setNextCursor(page.nextCursor);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "İlanlar yüklenemedi"));
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) {
      return;
    }
    setLoadingMore(true);
    try {
      const page = await getJobs(nextCursor);
      setJobs((current) => [...current, ...page.jobs]);
      setNextCursor(page.nextCursor);
    } catch {
      // sessizce yut, kullanıcı aşağı çekip tekrar deneyebilir
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleApply(message?: string) {
    if (!applyTarget) {
      return;
    }
    await applyToJob(applyTarget.id, message);
    setAppliedIds((current) => new Set(current).add(applyTarget.id));
  }

  const visibleJobs = useMemo(() => {
    const active = FILTERS.find((item) => item.key === filter) ?? FILTERS[0]!;
    const needle = query.trim().toLocaleLowerCase("tr-TR");
    return jobs.filter((job) => {
      if (!active.match(job)) return false;
      if (!needle) return true;
      return [job.title, job.employer.displayName, job.location].some((text) => text.toLocaleLowerCase("tr-TR").includes(needle));
    });
  }, [jobs, filter, query]);

  const header = (
    <View>
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Search size={16} color={colors.textTertiary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Pozisyon, klinik veya ilçe"
          placeholderTextColor={colors.textTertiary}
          style={[styles.searchInput, { color: colors.textPrimary }]}
          returnKeyType="search"
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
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
      </ScrollView>
      {!loading && !error ? (
        <Text style={[styles.count, { color: colors.textSecondary }]}>{visibleJobs.length} ilan</Text>
      ) : null}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.listWrap}>
        {header}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          {[0, 1, 2, 3, 4].map((index) => (
            <Skeleton key={index} height={44} style={styles.skeletonRow} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <>
      <FlatList
        style={styles.listWrap}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabInset }]}
        data={error ? [] : visibleJobs}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accentGold} />}
        onEndReachedThreshold={0.4}
        onEndReached={handleLoadMore}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.centered}>
            {error ? (
              <>
                <EmptyState icon={WifiOff} title="Bağlantı kurulamadı" description="İnternetini kontrol edip tekrar dene." />
                <Button label="Tekrar dene" onPress={loadInitial} style={styles.retry} />
              </>
            ) : (
              <EmptyState
                icon={Briefcase}
                title="Bu filtreye uyan ilan yok"
                description="Filtreyi değiştir ya da yeni ilanlar yayınlandığında tekrar bak."
              />
            )}
          </View>
        }
        ListFooterComponent={loadingMore ? <Skeleton height={44} style={styles.skeletonRow} /> : null}
        renderItem={({ item, index }) => {
          const summary = transparentSummary(item);
          const first = index === 0;
          const last = index === visibleJobs.length - 1;
          return (
            <Pressable
              onPress={() => setDetailTarget(item)}
              style={[
                styles.row,
                { backgroundColor: colors.surface },
                first && styles.rowFirst,
                last && styles.rowLast,
                !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
              ]}
              accessibilityRole="button"
            >
              <View style={[styles.avatar, { backgroundColor: avatarColor(item.employer.displayName) }]}>
                <Text style={styles.avatarText}>{item.employer.displayName.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.rowBody}>
                <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.title}
                  {item.workType ? ` · ${item.workType}` : ""}
                </Text>
                <Text style={[styles.rowMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {[item.employer.displayName, item.location].filter(Boolean).join(" · ")}
                </Text>
                {summary ? (
                  <Text style={[styles.rowSummary, { color: colors.success }]} numberOfLines={1}>{summary}</Text>
                ) : (
                  <Text style={[styles.rowMeta, { color: colors.textTertiary }]}>Maaş belirtilmemiş</Text>
                )}
              </View>
              <PopPressable onPress={() => toggleSaved(item.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel="İlanı kaydet">
                <Bookmark size={18} color={colors.textPrimary} fill={savedIds.has(item.id) ? colors.textPrimary : "transparent"} />
              </PopPressable>
            </Pressable>
          );
        }}
      />
      <JobDetailModal
        job={detailTarget}
        applied={detailTarget ? appliedIds.has(detailTarget.id) : false}
        saved={detailTarget ? savedIds.has(detailTarget.id) : false}
        onToggleSave={() => detailTarget && toggleSaved(detailTarget.id)}
        onClose={() => setDetailTarget(null)}
        onApply={() => setApplyTarget(detailTarget)}
        onOpenEmployer={() => detailTarget && setOrgTarget(detailTarget.employer.id)}
      />
      <ApplyModal
        visible={applyTarget !== null}
        jobTitle={applyTarget?.title ?? ""}
        onClose={() => setApplyTarget(null)}
        onSubmit={handleApply}
      />
      <OrgProfileModal visible={orgTarget !== null} orgUserId={orgTarget} onClose={() => setOrgTarget(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  listWrap: { flex: 1, paddingHorizontal: spacing.md },
  listContent: { paddingBottom: spacing.xl },
  search: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 42 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  chipRow: { gap: 8, paddingVertical: spacing.sm },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  count: { fontSize: 12, marginTop: 4, marginBottom: spacing.sm },
  card: { borderRadius: 16, padding: 12 },
  skeletonRow: { marginVertical: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  rowFirst: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  rowLast: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: "700" },
  rowMeta: { fontSize: 12, marginTop: 2 },
  rowSummary: { fontSize: 12, fontWeight: "600", marginTop: 2 },
  centered: { alignItems: "center", paddingTop: spacing.xxl },
  retry: { marginTop: spacing.md },
});
