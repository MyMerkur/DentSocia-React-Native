import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Bookmark, ImageOff, Plus } from 'lucide-react-native';
import { getApiErrorMessage } from '@dentsocia/api-client';
import {
  fontFamilies,
  radii,
  spacing,
  typographyPresets,
} from '@dentsocia/ui-tokens';
import { useTheme } from '../../../store/useThemeStore';
import { ModalShell } from '../../../components/ModalShell';
import { AnnouncementFeedScreen } from './AnnouncementFeedScreen';
import { Card } from '../../../components/Card';
import { Avatar } from '../../../components/Avatar';
import { Badge } from '../../../components/Badge';
import { EmptyState } from '../../../components/EmptyState';
import { Skeleton } from '../../../components/Skeleton';
import { getFeed, getSavedCases, saveCase, unsaveCase, type CaseItem } from '../../../services/caseApi';
import { useAuthStore } from '../../../store/useAuthStore';
import { InboxModal } from '../../inbox/components/InboxModal';
import { UserProfileModal } from '../../profiles/components/UserProfileModal';
import type { MainTabParamList } from '../../../navigation/MainTabNavigator';

function FeedCardSkeleton() {
  return (
    <Card style={styles.card}>
      <View style={styles.authorRow}>
        <Skeleton width={32} height={32} radius={16} />
        <Skeleton width={120} height={12} style={styles.skeletonName} />
      </View>
      <Skeleton height={220} radius={radii.sm} style={styles.skeletonImage} />
      <Skeleton width="70%" height={13} style={styles.skeletonLine} />
      <Skeleton width="40%" height={13} />
    </Card>
  );
}

export function FeedScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const [feedTab, setFeedTab] = useState<'cases' | 'news'>('cases');
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [messageTarget, setMessageTarget] = useState<{
    authorId: string;
    caseId: string;
  } | null>(null);
  const [profileTargetId, setProfileTargetId] = useState<string | null>(null);
  const currentUserId = useAuthStore(state => state.user?.id);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedCaseIds, setSavedCaseIds] = useState<Set<string>>(new Set());

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await getFeed();
      setCases(page.cases);
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Ana akış yüklenemedi'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
    getSavedCases().then(items => setSavedCaseIds(new Set(items.map(item => item.id)))).catch(() => undefined);
  }, [loadInitial]);

  async function toggleSavedCase(item: CaseItem) {
    const wasSaved = savedCaseIds.has(item.id);
    setSavedCaseIds(current => {
      const next = new Set(current);
      wasSaved ? next.delete(item.id) : next.add(item.id);
      return next;
    });
    try {
      if (wasSaved) await unsaveCase(item.id);
      else await saveCase(item.id);
    } catch (err) {
      setSavedCaseIds(current => {
        const next = new Set(current);
        wasSaved ? next.add(item.id) : next.delete(item.id);
        return next;
      });
      setError(getApiErrorMessage(err, 'Vaka kaydedilemedi'));
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const page = await getFeed();
      setCases(page.cases);
      setNextCursor(page.nextCursor);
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

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <FeedCardSkeleton />
        <FeedCardSkeleton />
      </View>
    );
  }

  return (
    <>
      <View style={{ backgroundColor: colors.surface, paddingTop: 6 }}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate('Create')}
          style={[styles.compose, { borderBottomColor: colors.border, marginHorizontal: 16, marginTop: 10, marginBottom: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surfaceElevated }]}
        >
          <View style={[styles.composeIcon, { backgroundColor: colors.iceBg }]}>
            <Plus size={21} color={colors.accentBlue} />
          </View>
          <Text style={[styles.composeText, { color: colors.textSecondary }]}>
            Bir vaka paylaş…
          </Text>
          <Plus size={21} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={[styles.feedTabs, { borderBottomColor: colors.border, marginHorizontal: 16 }]}>
          {(
            [
              ['cases', 'Vakalar'],
              ['news', 'Duyurular'],
            ] as const
          ).map(([key, label]) => (
            <TouchableOpacity
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: feedTab === key }}
              onPress={() => setFeedTab(key)}
              style={[
                styles.feedTab,
                feedTab === key && { borderBottomColor: colors.accentBlue },
              ]}
            >
              <Text
                style={[
                  styles.feedTabText,
                  {
                    color:
                      feedTab === key
                        ? colors.accentBlue
                        : colors.textSecondary,
                  },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {feedTab === 'news' ? (
        <AnnouncementFeedScreen />
      ) : (
        <FlatList
          style={[styles.container, { backgroundColor: colors.background }]}
          data={cases}
          keyExtractor={item => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accentGold}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={handleLoadMore}
          ListEmptyComponent={
            <View style={styles.centered}>
              {error ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {error}
                </Text>
              ) : (
                <EmptyState
                  icon={ImageOff}
                  title="Henüz vaka paylaşılmamış"
                  description="İlk vakanı paylaşarak akışı başlatan sen ol."
                  ctaLabel="Vaka Paylaş"
                  onCtaPress={() => navigation.navigate('Create')}
                />
              )}
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <Skeleton height={220} style={styles.footerSkeleton} />
            ) : null
          }
          renderItem={({ item }) => (
            <Card style={[styles.card, { borderBottomColor: colors.border, marginHorizontal: 14, marginBottom: 12, borderRadius: 18, borderWidth: 1 }]}>
              <View style={styles.authorRow}>
                <TouchableOpacity
                  onPress={() => setProfileTargetId(item.author.id)}
                >
                  <Avatar
                    name={item.author.displayName}
                    imageUrl={item.author.avatarUrl}
                    size="sm"
                  />
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={savedCaseIds.has(item.id) ? 'Kaydedilenlerden çıkar' : 'Vakayı kaydet'} onPress={() => toggleSavedCase(item)} style={styles.saveButton}>
                  <Bookmark size={17} color={savedCaseIds.has(item.id) ? colors.accentBlue : colors.textSecondary} fill={savedCaseIds.has(item.id) ? colors.accentBlue : 'transparent'} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setProfileTargetId(item.author.id)}
                >
                  <Text
                    style={[styles.authorName, { color: colors.textPrimary }]}
                  >
                    {item.author.displayName}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {item.title}
              </Text>
              {item.description ? (
                <Text
                  style={[styles.description, { color: colors.textSecondary }]}
                  numberOfLines={3}
                >
                  {item.description}
                </Text>
              ) : null}
              {item.specialties.length > 0 ? (
                <View style={styles.tagRow}>
                  {item.specialties.map(tag => (
                    <Badge key={tag} label={tag} variant="neutral" />
                  ))}
                </View>
              ) : null}

              <View style={[styles.actions, { borderTopColor: colors.border }]}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => setSelectedCase(item)}
                >
                  <Text
                    style={[styles.messageLink, { color: colors.accentBlue }]}
                  >
                    Vakayı incele ↗
                  </Text>
                </TouchableOpacity>
                {item.author.id !== currentUserId ? (
                  <TouchableOpacity
                    onPress={() =>
                      setMessageTarget({
                        authorId: item.author.id,
                        caseId: item.id,
                      })
                    }
                  >
                    <Text
                      style={[styles.messageLink, { color: colors.accentGold }]}
                    >
                      Yazara Mesaj
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </Card>
          )}
        />
      )}
      <ModalShell
        visible={!!selectedCase}
        onClose={() => setSelectedCase(null)}
      >
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setSelectedCase(null)}
        >
          <Text style={[styles.back, { color: colors.accentBlue }]}>
            ← Akış
          </Text>
        </TouchableOpacity>
        {selectedCase ? (
          <ScrollView>
            <Text style={[styles.detailTitle, { color: colors.textPrimary }]}>
              {selectedCase.title}
            </Text>
            <View style={styles.authorRow}>
              <Avatar
                name={selectedCase.author.displayName}
                imageUrl={selectedCase.author.avatarUrl}
              />
              <Text style={[styles.authorName, { color: colors.textPrimary }]}>
                {selectedCase.author.displayName}
              </Text>
            </View>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              {selectedCase.description}
            </Text>
            {(['before', 'during', 'after'] as const).map(stage => (
              <View key={stage}>
                <Text
                  style={[styles.stageTitle, { color: colors.textPrimary }]}
                >
                  {
                    {
                      before: 'Tedavi öncesi',
                      during: 'Tedavi süreci',
                      after: 'Sonuç',
                    }[stage]
                  }
                </Text>
                {selectedCase.images
                  .filter(image => image.stage === stage)
                  .map((image, index) => (
                    <Image
                      key={index}
                      source={{ uri: image.url }}
                      style={styles.image}
                    />
                  ))}
              </View>
            ))}
          </ScrollView>
        ) : null}
      </ModalShell>
      <InboxModal
        visible={messageTarget !== null}
        onClose={() => setMessageTarget(null)}
        startTarget={
          messageTarget
            ? {
                userId: messageTarget.authorId,
                context: { type: 'case', id: messageTarget.caseId },
              }
            : null
        }
      />
      <UserProfileModal
        visible={profileTargetId !== null}
        userId={profileTargetId}
        onClose={() => setProfileTargetId(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  compose: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
  },
  composeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composeText: { flex: 1, fontFamily: fontFamilies.medium, fontSize: 13 },
  feedTabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    borderBottomWidth: 0,
    gap: 24,
  },
  feedTab: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderBottomWidth: 0,
    borderBottomColor: 'transparent',
  },
  feedTabText: { fontFamily: fontFamilies.bold, fontSize: 12 },
  meta: { fontSize: 10, marginTop: 4 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  back: {
    fontFamily: fontFamilies.semibold,
    fontSize: 13,
    paddingVertical: 14,
  },
  detailTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 25,
    lineHeight: 34,
    marginVertical: 20,
  },
  stageTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    marginVertical: 20,
  },

  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.md,
  },
  errorText: {
    ...typographyPresets.body,
  },
  card: {
    marginHorizontal: 14,
    marginBottom: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  skeletonName: {
    marginLeft: spacing.sm,
  },
  skeletonImage: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  skeletonLine: {
    marginBottom: spacing.xs,
  },
  footerSkeleton: {
    marginHorizontal: spacing.md,
    marginVertical: spacing.md,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  authorName: {
    ...typographyPresets.bodySmall,
  },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  title: {
    ...typographyPresets.h2,
    marginBottom: spacing.xs,
    fontFamily: 'Manrope-Bold',
  },
  description: {
    ...typographyPresets.body,
    fontFamily: 'Manrope-Regular',
    lineHeight: 22,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  messageLink: {
    ...typographyPresets.bodySmall,
    marginTop: spacing.sm,
  },
  saveButton: { padding: 6, marginLeft: 'auto' },
});
