import { ModalShell } from '../../../components/ModalShell';
import { JobDetailPage } from './JobDetailPage';
import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bookmark, Briefcase } from 'lucide-react-native';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { spacing, typographyPresets } from '@dentsocia/ui-tokens';
import { applyToJob, getJobs, getSavedJobs, saveJob, unsaveJob, type JobItem } from '../../../services/jobApi';
import { ApplyModal } from './ApplyModal';
import { OrgProfileModal } from '../../orgs/components/OrgProfileModal';
import { useTheme } from '../../../store/useThemeStore';
import { Card } from '../../../components/Card';
import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { EmptyState } from '../../../components/EmptyState';
import { SkeletonRow } from '../../../components/Skeleton';
import { CANDIDATE_ROLES } from '@dentsocia/shared-constants';
import { useAuthStore } from '../../../store/useAuthStore';

export function JobListTab() {
  const { colors } = useTheme();
  const role = useAuthStore(state => state.user?.role);
  const canSaveJobs = role ? (CANDIDATE_ROLES as readonly string[]).includes(role) : false;
  const [detailTarget, setDetailTarget] = useState<JobItem | null>(null);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applyTarget, setApplyTarget] = useState<JobItem | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [orgTarget, setOrgTarget] = useState<string | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await getJobs();
      setJobs(page.jobs);
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(getApiErrorMessage(err, 'İlanlar yüklenemedi'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
    if (canSaveJobs) getSavedJobs().then(items => setSavedJobIds(new Set(items.map(item => item.id)))).catch(() => undefined);
  }, [loadInitial, canSaveJobs]);

  async function toggleSavedJob(jobId: string) {
    const saved = savedJobIds.has(jobId);
    setSavedJobIds(current => { const next = new Set(current); saved ? next.delete(jobId) : next.add(jobId); return next; });
    try { if (saved) await unsaveJob(jobId); else await saveJob(jobId); }
    catch (err) {
      setSavedJobIds(current => { const next = new Set(current); saved ? next.add(jobId) : next.delete(jobId); return next; });
      setError(getApiErrorMessage(err, 'İlan kaydedilemedi'));
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const page = await getJobs();
      setJobs(page.jobs);
      setNextCursor(page.nextCursor);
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

  if (loading) {
    return (
      <View style={styles.skeletonList}>
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </View>
    );
  }

  return (
    <>
      <FlatList
        data={jobs}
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
                icon={Briefcase}
                title="Şu anda açık ilan yok"
                description="Yeni ilanlar yayınlandığında burada göreceksin."
              />
            )}
          </View>
        }
        ListFooterComponent={loadingMore ? <SkeletonRow /> : null}
        renderItem={({ item }) => {
          return (
            <Card style={[styles.card, { borderRadius: 16, marginHorizontal: 16, marginBottom: 12, borderWidth: 1 }]}>
              <View style={styles.cardTop}>
                <TouchableOpacity onPress={() => setOrgTarget(item.employer.id)}>
                  <Text style={[styles.employerName, { color: colors.textSecondary }]}>{item.employer.displayName}</Text>
                </TouchableOpacity>
                {canSaveJobs ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={savedJobIds.has(item.id) ? 'Kaydedilenlerden çıkar' : 'İlanı kaydet'} onPress={() => toggleSavedJob(item.id)}>
                  <Bookmark size={18} color={savedJobIds.has(item.id) ? colors.accentBlue : colors.textSecondary} fill={savedJobIds.has(item.id) ? colors.accentBlue : 'transparent'} />
                </TouchableOpacity> : null}
              </View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {item.title}
              </Text>
              {item.location ? (
                <Text
                  style={[styles.location, { color: colors.textSecondary }]}
                >
                  {item.location}
                </Text>
              ) : null}
              {item.description ? (
                <Text
                  style={[styles.description, { color: colors.textSecondary }]}
                  numberOfLines={3}
                >
                  {item.description}
                </Text>
              ) : null}
              <View style={styles.tagRow}>
                {item.isTransparent ? (
                  <Text style={[styles.salary, { color: colors.textPrimary }]}>
                    {item.salaryMin && item.salaryMax
                      ? `₺${item.salaryMin.toLocaleString(
                          'tr-TR',
                        )}–${item.salaryMax.toLocaleString('tr-TR')}`
                      : 'Şeffaf ilan'}
                  </Text>
                ) : (
                  <Text
                    style={[
                      styles.unspecifiedSalary,
                      { color: colors.textTertiary },
                    ]}
                  >
                    Maaş belirtilmemiş
                  </Text>
                )}
                {item.branch ? (
                  <Badge label={item.branch} variant="neutral" />
                ) : null}
                {item.workType ? (
                  <Badge label={item.workType} variant="neutral" />
                ) : null}
                {item.hasSgk ? (
                  <Badge label="SGK var" variant="success" />
                ) : null}
                {item.specialties.map(tag => (
                  <Badge key={tag} label={tag} variant="neutral" />
                ))}
              </View>
              <Button
                label="İlanı incele →"
                onPress={() => setDetailTarget(item)}
                fullWidth
                style={styles.applyButton}
              />
            </Card>
          );
        }}
      />
      <ModalShell
        visible={!!detailTarget}
        onClose={() => setDetailTarget(null)}
      >
        <Button
          label="← İlanlar"
          variant="ghost"
          onPress={() => setDetailTarget(null)}
        />
        {detailTarget ? (
          <JobDetailPage
            job={detailTarget}
            applied={appliedIds.has(detailTarget.id)}
            onApply={() => {
              setApplyTarget(detailTarget);
              setDetailTarget(null);
            }}
            onEmployer={() => {
              setOrgTarget(detailTarget.employer.id);
              setDetailTarget(null);
            }}
          />
        ) : null}
      </ModalShell>
      <ApplyModal
        visible={applyTarget !== null}
        jobTitle={applyTarget?.title ?? ''}
        onClose={() => setApplyTarget(null)}
        onSubmit={handleApply}
      />
      <OrgProfileModal
        visible={orgTarget !== null}
        orgUserId={orgTarget}
        onClose={() => setOrgTarget(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  salary: {
    fontSize: 22,
    fontWeight: '700',
    width: '100%',
    marginVertical: 10,
  },
  skeletonList: {
    padding: spacing.md,
    gap: spacing.md,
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
    margin: spacing.md,
    marginBottom: 0,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  employerName: {
    ...typographyPresets.bodySmall,
    marginBottom: spacing.xs,
    fontFamily: 'Manrope-Bold',
  },
  title: {
    ...typographyPresets.h2,
    fontFamily: 'Manrope-Bold',
  },
  location: {
    ...typographyPresets.bodySmall,
    marginTop: 2,
    fontFamily: 'Manrope-Regular',
    lineHeight: 22,
  },
  description: {
    ...typographyPresets.body,
    marginTop: spacing.xs,
    fontFamily: 'Manrope-Regular',
    lineHeight: 22,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  unspecifiedSalary: {
    ...typographyPresets.meta,
  },
  applyButton: {
    marginTop: spacing.md,
  },
});
