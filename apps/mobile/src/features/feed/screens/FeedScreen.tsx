import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useHideTabBarOnScroll } from "../../../navigation/useHideTabBarOnScroll";
import { useTabBarInset } from "../../../navigation/useTabBarInset";

import { PopPressable } from "../../../components/PopPressable";
import { useNavigation, type NavigationProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bookmark, Heart, ImageOff, MessageCircle, Plus, Newspaper, Send } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Avatar } from "../../../components/Avatar";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";
import { Button } from "../../../components/Button";
import { getFeed, setCaseLike, setCaseSave, type CaseItem } from "../../../services/caseApi";
import { isAxiosError } from "axios";
import { getAnnouncements, type AnnouncementItem } from "../../../services/announcementApi";
import { LockedFeed } from "../components/LockedFeed";
import { CaseDetailModal } from "../../cases/components/CaseDetailModal";
import { relativeTime } from "../../cases/relativeTime";
import { useAuthStore } from "../../../store/useAuthStore";
import { InboxModal } from "../../inbox/components/InboxModal";
import { UserProfileModal } from "../../profiles/components/UserProfileModal";
import { NotificationsHeaderButton } from "../../notifications/components/NotificationsHeaderButton";
import type { MainTabParamList } from "../../../navigation/MainTabNavigator";

// Figma H9 · Akış — başlık + "+" + bildirim, çipler (Tümü/Vakalar/Yazılar/Haberler) ve
// önce/sonra görselli vaka kartları. Şu an backend yalnızca vaka döndürüyor; Yazılar ve
// Haberler = platform/rehber duyuruları (announcements). Yazılar için henüz içerik türü yok → "yakında".
type FeedFilter = "all" | "cases" | "posts" | "news";
const FILTERS: { key: FeedFilter; label: string }[] = [
  { key: "all", label: "Tümü" },
  { key: "cases", label: "Vakalar" },
  { key: "posts", label: "Yazılar" },
  { key: "news", label: "Haberler" },
];

function FeedCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton height={220} radius={16} />
      <View style={styles.authorRow}>
        <Skeleton width={32} height={32} radius={16} />
        <Skeleton width={140} height={12} />
      </View>
    </View>
  );
}

export function FeedScreen() {
  const tabInset = useTabBarInset();
  const handleScroll = useHideTabBarOnScroll();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FeedFilter>("all");
  const [messageTarget, setMessageTarget] = useState<{ authorId: string; caseId: string } | null>(null);
  const [profileTargetId, setProfileTargetId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [news, setNews] = useState<AnnouncementItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);

  useEffect(() => {
    if (filter !== "news") return;
    setNewsLoading(true);
    getAnnouncements()
      .then((page) => setNews(page.announcements))
      .catch(() => setNews([]))
      .finally(() => setNewsLoading(false));
  }, [filter]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await getFeed();
      setCases(page.cases);
      setNextCursor(page.nextCursor);
      setLocked(false);
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 403) {
        setLocked(true);
      } else {
        setError(getApiErrorMessage(err, "Ana akış yüklenemedi"));
      }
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
      const page = await getFeed();
      setCases(page.cases);
      setNextCursor(page.nextCursor);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Ana akış yüklenemedi"));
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
      const page = await getFeed(nextCursor);
      setCases((current) => [...current, ...page.cases]);
      setNextCursor(page.nextCursor);
    } catch {
      // Sessizce yut: kullanıcı listeyi kaydırmaya devam edebilsin, aşağı çekip yenileyerek tekrar deneyebilir
    } finally {
      setLoadingMore(false);
    }
  }

  // Detay ekranındaki beğeni/kaydet/yorum değişimini listeye yansıt.
  function syncCase(next: CaseItem) {
    setCases((current) => current.map((item) => (item.id === next.id ? { ...item, ...next } : item)));
  }

  async function toggleLike(item: CaseItem) {
    const liked = !item.likedByMe;
    syncCase({ ...item, likedByMe: liked, likeCount: item.likeCount + (liked ? 1 : -1) });
    try {
      syncCase(await setCaseLike(item.id, liked));
    } catch {
      syncCase(item);
    }
  }

  async function toggleSave(item: CaseItem) {
    const saved = !item.savedByMe;
    syncCase({ ...item, savedByMe: saved });
    try {
      syncCase(await setCaseSave(item.id, saved));
    } catch {
      syncCase(item);
    }
  }

  // Yazılar / Haberler için henüz içerik kaynağı yok.
  const visibleCases = useMemo(() => (filter === "posts" || filter === "news" ? [] : cases), [cases, filter]);

  const header = (
    <View style={{ paddingTop: insets.top + spacing.sm }}>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Akış</Text>
        <View style={styles.titleActions}>
          <Pressable
            onPress={() => navigation.navigate("Create")}
            style={[styles.roundButton, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Yeni vaka paylaş"
          >
            <Plus size={18} color={colors.textPrimary} />
          </Pressable>
          <NotificationsHeaderButton />
        </View>
      </View>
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
    </View>
  );

  if (locked) {
    return <LockedFeed onVerified={loadInitial} />;
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {header}
        <FeedCardSkeleton />
      </View>
    );
  }

  const comingSoon = filter === "posts";

  return (
    <>
      <FlatList
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabInset }]}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        data={error ? [] : visibleCases}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accentGold} />}
        onEndReachedThreshold={0.4}
        onEndReached={handleLoadMore}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.centered}>
            {error ? (
              <>
                <EmptyState icon={ImageOff} title="Akış yüklenemedi" description={error} />
                <Button label="Tekrar dene" onPress={loadInitial} style={styles.retry} />
              </>
            ) : filter === "news" ? (
              newsLoading ? (
                <Skeleton height={90} />
              ) : news.length === 0 ? (
                <EmptyState icon={Newspaper} title="Henüz haber yok" description="Yeni duyurular burada görünür." />
              ) : (
                <View style={styles.newsList}>
                  {news.map((item) => (
                    <View key={item.id} style={[styles.newsCard, { backgroundColor: colors.surface }]}>
                      <Text style={[styles.newsKind, { color: colors.textSecondary }]}>
                        {item.type === "editorial" ? "REHBER" : "PLATFORM"} · {relativeTime(item.createdAt)}
                      </Text>
                      <Text style={[styles.newsTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                      {item.body ? <Text style={[styles.newsBody, { color: colors.textSecondary }]}>{item.body}</Text> : null}
                    </View>
                  ))}
                </View>
              )
            ) : comingSoon ? (
              <EmptyState icon={Newspaper} title="Yazılar yakında" description="Bu içerik türü hazır olduğunda burada göreceksin." />
            ) : (
              <EmptyState
                icon={ImageOff}
                title="Henüz vaka paylaşılmamış"
                description="İlk vakanı paylaşarak akışı başlatan sen ol."
                ctaLabel="Vaka Paylaş"
                onCtaPress={() => navigation.navigate("Create")}
              />
            )}
          </View>
        }
        ListFooterComponent={loadingMore ? <Skeleton height={220} style={styles.footerSkeleton} /> : null}
        renderItem={({ item }) => {
          const before = item.images.find((image) => image.stage === "before");
          const after = item.images.find((image) => image.stage === "after");
          const pair = before && after;
          const single = item.images[0];
          return (
            <View style={styles.card}>
              {pair ? (
                <View style={styles.pair}>
                  <View style={styles.pairHalf}>
                    <Image source={{ uri: before.url }} style={styles.pairImage} />
                    <Text style={styles.stageLabel}>Öncesi</Text>
                  </View>
                  <View style={styles.pairHalf}>
                    <Image source={{ uri: after.url }} style={styles.pairImage} />
                    <Text style={styles.stageLabel}>Sonrası</Text>
                  </View>
                </View>
              ) : single ? (
                <Image source={{ uri: single.url }} style={[styles.singleImage, { backgroundColor: colors.surfaceElevated }]} />
              ) : null}

              <View style={styles.authorRow}>
                <Pressable onPress={() => setProfileTargetId(item.author.id)} style={styles.authorLeft} accessibilityRole="button">
                  <Avatar name={item.author.displayName} imageUrl={item.author.avatarUrl} size="sm" />
                  <View>
                    <Text style={[styles.authorName, { color: colors.textPrimary }]}>{item.author.displayName}</Text>
                    <Text style={[styles.authorMeta, { color: colors.textSecondary }]}>{relativeTime(item.createdAt)}</Text>
                  </View>
                </Pressable>
                {item.author.id !== currentUserId ? (
                  <Pressable
                    onPress={() => setMessageTarget({ authorId: item.author.id, caseId: item.id })}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Yazara mesaj"
                  >
                    <Send size={19} color={colors.textPrimary} />
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.actionRow}>
                <PopPressable onPress={() => toggleLike(item)} style={styles.actionItem} accessibilityRole="button" accessibilityLabel="Beğen">
                  <Heart size={20} color={item.likedByMe ? colors.danger : colors.textPrimary} fill={item.likedByMe ? colors.danger : "transparent"} />
                  <Text style={[styles.actionCount, { color: colors.textPrimary }]}>{item.likeCount}</Text>
                </PopPressable>
                <Pressable onPress={() => setDetailId(item.id)} style={styles.actionItem} accessibilityRole="button" accessibilityLabel="Yorumlar">
                  <MessageCircle size={20} color={colors.textPrimary} />
                  <Text style={[styles.actionCount, { color: colors.textPrimary }]}>{item.commentCount}</Text>
                </Pressable>
                <View style={styles.actionSpacer} />
                <PopPressable onPress={() => toggleSave(item)} accessibilityRole="button" accessibilityLabel="Kaydet">
                  <Bookmark size={20} color={colors.textPrimary} fill={item.savedByMe ? colors.textPrimary : "transparent"} />
                </PopPressable>
              </View>

              <Pressable onPress={() => setDetailId(item.id)}>
                <Text style={[styles.caseTitle, { color: colors.textPrimary }]}>{item.title}</Text>
              </Pressable>
              {item.description ? (
                <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={3}>
                  {item.description}
                </Text>
              ) : null}
              {item.specialties.length > 0 ? (
                <View style={styles.tagRow}>
                  {item.specialties.map((tag) => (
                    <View key={tag} style={[styles.tag, { backgroundColor: colors.surface }]}>
                      <Text style={[styles.tagText, { color: colors.textSecondary }]}>{tag}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        }}
      />

      <InboxModal
        visible={messageTarget !== null}
        onClose={() => setMessageTarget(null)}
        startTarget={
          messageTarget ? { userId: messageTarget.authorId, context: { type: "case", id: messageTarget.caseId } } : null
        }
      />
      <CaseDetailModal caseId={detailId} onClose={() => setDetailId(null)} onChanged={syncCase} />
      <UserProfileModal visible={profileTargetId !== null} userId={profileTargetId} onClose={() => setProfileTargetId(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  newsList: { width: "100%", paddingHorizontal: spacing.md, gap: 8 },
  newsCard: { borderRadius: 16, padding: 14 },
  newsKind: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  newsTitle: { fontSize: 14, fontWeight: "800", marginTop: 4 },
  newsBody: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  container: { flex: 1 },
  listContent: { paddingBottom: spacing.xl },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md },
  title: { fontSize: 32, lineHeight: 38, fontWeight: "800" },
  titleActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  roundButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  chipRow: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  centered: { alignItems: "center", paddingTop: spacing.xxl, paddingHorizontal: spacing.md },
  retry: { marginTop: spacing.md },
  card: { paddingHorizontal: spacing.md, marginTop: spacing.sm, marginBottom: spacing.md },
  pair: { flexDirection: "row", height: 220, borderRadius: 16, overflow: "hidden", gap: 2 },
  pairHalf: { flex: 1 },
  pairImage: { width: "100%", height: "100%" },
  stageLabel: {
    position: "absolute",
    left: 10,
    bottom: 10,
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: "hidden",
  },
  singleImage: { width: "100%", aspectRatio: 4 / 3, borderRadius: 16 },
  authorRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  authorLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  authorName: { fontSize: 13, fontWeight: "700" },
  authorMeta: { fontSize: 11, marginTop: 1 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: spacing.sm },
  actionItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionCount: { fontSize: 13, fontWeight: "600" },
  actionSpacer: { flex: 1 },
  caseTitle: { fontSize: 16, fontWeight: "700", marginTop: spacing.sm },
  description: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: spacing.sm },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  tagText: { fontSize: 11, fontWeight: "600" },
  footerSkeleton: { marginHorizontal: spacing.md, marginVertical: spacing.md },
});
