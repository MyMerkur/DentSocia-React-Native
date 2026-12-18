import { DetailDisclosure } from '../../../components/DetailDisclosure';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, Bookmark, BookmarkCheck, BriefcaseBusiness, Clock3, FileText, Megaphone, ChevronRight, TrendingUp } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { spacing, typographyPresets } from '@dentsocia/ui-tokens';
import { useTheme } from '../../../store/useThemeStore';
import { Card } from '../../../components/Card';
import { EmptyState } from '../../../components/EmptyState';
import { Skeleton } from '../../../components/Skeleton';
import {
  getAnnouncements,
  getSavedAnnouncements,
  saveAnnouncement,
  unsaveAnnouncement,
  type AnnouncementItem,
} from '../../../services/announcementApi';
import { useAuthStore } from '../../../store/useAuthStore';
import { getJobs, getMyJobs, getMyApplications, getJobApplications, type JobItem, type MyApplicationItem, type JobApplicantItem } from '../../../services/jobApi';
import { EMPLOYER_ROLES } from '@dentsocia/shared-constants';
import { ModalShell } from '../../../components/ModalShell';

// PRD v3 §9.4 — salt okunur duyuru akışı: FEATURE_FLAGS.socialFeed kapalıyken Ana Sayfa'nın
// varsayılanı. Sistem olayları + admin içerikleri, yorum/beğeni/algoritma yok — bu yüzden
// FeedScreen'in aksine yazar/mesajlaşma/profil bağlantısı hiç yok, sadece başlık+gövde+tarih.
function AnnouncementCardSkeleton() {
  return (
    <Card style={styles.card}>
      <Skeleton width="60%" height={14} style={styles.skeletonTitle} />
      <Skeleton width="90%" height={12} style={styles.skeletonLine} />
      <Skeleton width="40%" height={12} />
    </Card>
  );
}

export function AnnouncementFeedScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const role = useAuthStore(state => state.user?.role);
  const isEmployer = role ? (EMPLOYER_ROLES as readonly string[]).includes(role) : false;
  const [jobCount, setJobCount] = useState<number | null>(null);
  const [applicationCount, setApplicationCount] = useState<number | null>(null);
  const [clinicApplicants, setClinicApplicants] = useState<(JobApplicantItem & { jobTitle: string })[]>([]);
  const [weeklyApplicationCount, setWeeklyApplicationCount] = useState<number | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [savedAnnouncementIds, setSavedAnnouncementIds] = useState<Set<string>>(new Set());
  const [weeklySummaryVisible, setWeeklySummaryVisible] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await getAnnouncements();
      setAnnouncements(page.announcements);
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Duyurular yüklenemedi'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
    getSavedAnnouncements().then(items => setSavedAnnouncementIds(new Set(items.map(item => item.id)))).catch(() => {});
  }, [loadInitial]);

  async function toggleSavedAnnouncement(id: string) {
    const wasSaved = savedAnnouncementIds.has(id);
    setSavedAnnouncementIds(current => {
      const next = new Set(current);
      wasSaved ? next.delete(id) : next.add(id);
      return next;
    });
    try {
      if (wasSaved) await unsaveAnnouncement(id);
      else await saveAnnouncement(id);
    } catch (err) {
      setSavedAnnouncementIds(current => {
        const next = new Set(current);
        wasSaved ? next.add(id) : next.delete(id);
        return next;
      });
      setError(getApiErrorMessage(err, 'Yazı kaydedilemedi'));
    }
  }

  useEffect(() => {
    if (isEmployer) {
      getMyJobs()
        .then(async (items: JobItem[]) => {
          const openJobs = items.filter(item => item.status === 'open');
          setJobCount(openJobs.length);
          const applications = (await Promise.all(openJobs.map(async job =>
            (await getJobApplications(job.id).catch(() => [])).map(application => ({ ...application, jobTitle: job.title })),
          ))).flat();
          const pending = applications.filter(application => application.status === 'pending');
          const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
          setWeeklyApplicationCount(applications.filter(application => new Date(application.createdAt).getTime() >= weekAgo).length);
          setClinicApplicants(pending.slice(0, 3));
          setApplicationCount(pending.length);
        })
        .catch(() => {
          setJobCount(null);
          setApplicationCount(null);
          setWeeklyApplicationCount(null);
          setClinicApplicants([]);
        });
    } else {
      getJobs().then(page => setJobCount(page.jobs.length)).catch(() => setJobCount(null));
    }
    if (!isEmployer) getMyApplications().then((items: MyApplicationItem[]) => setApplicationCount(items.length)).catch(() => setApplicationCount(null));
  }, [isEmployer]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const page = await getAnnouncements();
      setAnnouncements(page.announcements);
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Duyurular yüklenemedi'));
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
      const page = await getAnnouncements(nextCursor);
      setAnnouncements(current => [...current, ...page.announcements]);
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
        <View style={styles.welcome}><TodayDashboard isEmployer={isEmployer} jobCount={jobCount} applicationCount={applicationCount} weeklyApplicationCount={weeklyApplicationCount} clinicApplicants={clinicApplicants} colors={colors} onCareer={() => navigation.navigate('Career')} onWeeklySummary={() => setWeeklySummaryVisible(true)} /></View>
        <AnnouncementCardSkeleton />
        <AnnouncementCardSkeleton />
      </View>
    );
  }

  return (
    <>
    <FlatList
      style={[styles.container, { backgroundColor: colors.background }]}
      data={announcements}
      ListHeaderComponent={<View style={styles.welcome}><TodayDashboard isEmployer={isEmployer} jobCount={jobCount} applicationCount={applicationCount} weeklyApplicationCount={weeklyApplicationCount} clinicApplicants={clinicApplicants} colors={colors} onCareer={() => navigation.navigate('Career')} onWeeklySummary={() => setWeeklySummaryVisible(true)} /><Text style={[styles.sectionLabel,{color:colors.textPrimary}]}>Duyurular</Text></View>}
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
              icon={Megaphone}
              title="Henüz duyuru yok"
              description="Yeni duyurular burada görünecek."
            />
          )}
        </View>
      }
      ListFooterComponent={
        loadingMore ? (
          <Skeleton height={80} style={styles.footerSkeleton} />
        ) : null
      }
      renderItem={({ item }) => (
        <DetailDisclosure
          screenId="B02D"
          title={item.title}
          subtitle={new Date(item.createdAt).toLocaleDateString('tr-TR')}
          error={error}
        >
          <Card style={styles.card}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={savedAnnouncementIds.has(item.id) ? 'Kaydedilenlerden çıkar' : 'Yazıyı kaydet'} onPress={() => toggleSavedAnnouncement(item.id)} style={styles.saveButton}>
              {savedAnnouncementIds.has(item.id) ? <BookmarkCheck size={17} color={colors.accentBlue} /> : <Bookmark size={17} color={colors.textSecondary} />}
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {item.title}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              {item.body}
            </Text>
            <Text style={[styles.date, { color: colors.textTertiary }]}>
              {new Date(item.createdAt).toLocaleDateString('tr-TR')}
            </Text>
          </Card>
        </DetailDisclosure>
      )}
    />
    <WeeklySummaryModal visible={weeklySummaryVisible} onClose={() => setWeeklySummaryVisible(false)} applicationCount={weeklyApplicationCount} pendingCount={applicationCount} openJobCount={jobCount} applicants={clinicApplicants} colors={colors} />
    </>
  );
}

function TodayDashboard({ isEmployer, jobCount, applicationCount, weeklyApplicationCount, clinicApplicants, colors, onCareer, onWeeklySummary }: { isEmployer: boolean; jobCount: number | null; applicationCount: number | null; weeklyApplicationCount: number | null; clinicApplicants: (JobApplicantItem & { jobTitle: string })[]; colors: ReturnType<typeof useTheme>['colors']; onCareer: () => void; onWeeklySummary: () => void }) {
  const metrics = isEmployer
    ? [{ label: 'Açık ilan', value: jobCount ?? '—', Icon: BriefcaseBusiness }, { label: 'Bekleyen başvuru', value: applicationCount ?? '—', Icon: FileText }, { label: 'Bu hafta', value: weeklyApplicationCount ?? '—', Icon: Clock3 }]
    : [{ label: 'İlanlar', value: jobCount ?? '—', Icon: BriefcaseBusiness }, { label: 'Başvurularım', value: applicationCount ?? '—', Icon: FileText }, { label: 'Mesajlar', value: '›', Icon: Clock3 }];
  return <>
    <Text style={[styles.kicker,{color:colors.textSecondary}]}>DENTSOCIA  /  BUGÜN</Text>
    <Text style={[styles.welcomeTitle,{color:colors.textPrimary}]}>{isEmployer ? 'Ekibinin gündemi.' : 'Bugün senin için.'}</Text>
    <Text style={[styles.welcomeCopy,{color:colors.textSecondary}]}>{isEmployer ? 'İlanlarını ve aday başvurularını tek yerden takip et.' : 'Yeni fırsatları ve mesleki gelişmeleri keşfet.'}</Text>
    <View style={styles.metricRow}>{metrics.map(({label,value,Icon})=><TouchableOpacity key={label} onPress={isEmployer && label === 'Bu hafta' ? onWeeklySummary : onCareer} style={[styles.metricCard,{backgroundColor:colors.surface,borderColor:colors.border}]}><Icon size={16} color={colors.accentBlue}/><Text style={[styles.metricValue,{color:colors.textPrimary}]}>{value}</Text><Text style={[styles.metricLabel,{color:colors.textSecondary}]}>{label}</Text></TouchableOpacity>)}</View>
    {isEmployer ? <TouchableOpacity accessibilityRole="button" onPress={onWeeklySummary} style={styles.weekLink}><TrendingUp size={14} color={colors.accentBlue}/><Text style={[styles.weekLinkText,{color:colors.accentBlue}]}>Haftalık özeti görüntüle</Text><ChevronRight size={14} color={colors.accentBlue}/></TouchableOpacity> : null}
    {isEmployer ? <View style={styles.applicantSection}><View style={styles.applicantHeading}><Text style={[styles.applicantTitle, { color: colors.textPrimary }]}>Yeni başvurular</Text><TouchableOpacity onPress={onCareer} style={styles.applicantAll}><Text style={{ color: colors.accentBlue, fontFamily: 'Manrope-Bold', fontSize: 10 }}>Tümü</Text><ChevronRight size={12} color={colors.accentBlue} /></TouchableOpacity></View>{clinicApplicants.length ? clinicApplicants.map(item => <TouchableOpacity key={item.id} onPress={onCareer} style={[styles.applicantRow, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.applicantAvatar, { backgroundColor: colors.iceBg }]}><Text style={[styles.applicantInitial, { color: colors.accentBlue }]}>{item.applicant.displayName.slice(0, 1).toLocaleUpperCase('tr')}</Text></View><View style={styles.applicantCopy}><Text numberOfLines={1} style={[styles.applicantName, { color: colors.textPrimary }]}>{item.applicant.displayName}</Text><Text numberOfLines={1} style={[styles.applicantJob, { color: colors.textSecondary }]}>{item.jobTitle || 'İlan başvurusu'}</Text></View><ChevronRight size={16} color={colors.textTertiary} /></TouchableOpacity>) : <Text style={[styles.noApplicants, { color: colors.textSecondary }]}>Bekleyen başvuru yok</Text>}</View> : null}
  </>;
}

function WeeklySummaryModal({ visible, onClose, applicationCount, pendingCount, openJobCount, applicants, colors }: { visible: boolean; onClose: () => void; applicationCount: number | null; pendingCount: number | null; openJobCount: number | null; applicants: (JobApplicantItem & { jobTitle: string })[]; colors: ReturnType<typeof useTheme>['colors'] }) {
  const metrics = [
    { label: 'Yeni başvuru · 7 gün', value: applicationCount ?? '—', Icon: FileText },
    { label: 'Bekleyen aday', value: pendingCount ?? '—', Icon: Clock3 },
    { label: 'Açık ilan', value: openJobCount ?? '—', Icon: BriefcaseBusiness },
  ];
  return <ModalShell visible={visible} onClose={onClose}>
    <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.summaryBack}><ArrowLeft size={17} color={colors.accentBlue}/><Text style={[styles.summaryBackText,{color:colors.accentBlue}]}>Bugün</Text></TouchableOpacity>
    <Text style={[styles.kicker,{color:colors.textSecondary}]}>DENTSOCIA  /  KLİNİK</Text>
    <Text style={[styles.summaryTitle,{color:colors.textPrimary}]}>Geçen haftanız</Text>
    <Text style={[styles.summaryCopy,{color:colors.textSecondary}]}>Son 7 gündeki ilan ve başvuru durumu.</Text>
    <View style={styles.summaryMetrics}>{metrics.map(({label,value,Icon})=><View key={label} style={[styles.summaryMetric,{backgroundColor:colors.surface,borderColor:colors.border}]}><Icon size={16} color={colors.accentBlue}/><Text style={[styles.summaryValue,{color:colors.textPrimary}]}>{value}</Text><Text style={[styles.metricLabel,{color:colors.textSecondary}]}>{label}</Text></View>)}</View>
    <Text style={[styles.applicantTitle,{color:colors.textPrimary,marginTop:20}]}>Adaylarla devam et</Text>
    {applicants.length ? applicants.map(item=><View key={item.id} style={[styles.applicantRow,{backgroundColor:colors.surface,borderColor:colors.border}]}><View style={[styles.applicantAvatar,{backgroundColor:colors.iceBg}]}><Text style={[styles.applicantInitial,{color:colors.accentBlue}]}>{item.applicant.displayName.slice(0,1).toLocaleUpperCase('tr')}</Text></View><View style={styles.applicantCopy}><Text numberOfLines={1} style={[styles.applicantName,{color:colors.textPrimary}]}>{item.applicant.displayName}</Text><Text numberOfLines={1} style={[styles.applicantJob,{color:colors.textSecondary}]}>{item.jobTitle}</Text></View><ChevronRight size={16} color={colors.textTertiary}/></View>) : <Text style={[styles.noApplicants,{color:colors.textSecondary}]}>Bu hafta yeni başvuru bulunmuyor.</Text>}
  </ModalShell>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  welcome: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  kicker: { fontSize: 10, letterSpacing: 1, fontFamily: 'Manrope-Bold' },
  welcomeTitle: { fontFamily: 'Manrope-Bold', fontSize: 24, letterSpacing: -0.6, marginTop: 10 },
  welcomeCopy: { fontSize: 12, lineHeight: 19, marginTop: 5 },
  sectionLabel: { fontFamily: 'Manrope-Bold', fontSize: 15, marginTop: 20 },
  metricRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  metricCard: { flex: 1, minHeight: 86, borderRadius: 15, borderWidth: 1, padding: 11, gap: 4 },
  metricValue: { fontFamily: 'Manrope-Bold', fontSize: 18 },
  metricLabel: { fontSize: 10, lineHeight: 13 },
  applicantSection: { marginTop: 18 },
  applicantHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  applicantTitle: { fontFamily: 'Manrope-Bold', fontSize: 14 },
  applicantAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  applicantRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 13, paddingHorizontal: 10, marginBottom: 7 },
  applicantAvatar: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  applicantInitial: { fontFamily: 'Manrope-Bold', fontSize: 12 },
  applicantCopy: { flex: 1 },
  applicantName: { fontFamily: 'Manrope-Bold', fontSize: 11 },
  applicantJob: { fontSize: 10, marginTop: 3 },
  noApplicants: { fontSize: 11, paddingVertical: 12 },
  weekLink: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-end', paddingVertical: 4 },
  weekLinkText: { fontFamily: 'Manrope-Bold', fontSize: 10 },
  summaryBack: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 8 },
  summaryBackText: { fontFamily: 'Manrope-Bold', fontSize: 12, marginLeft: 4 },
  summaryTitle: { fontFamily: 'Manrope-Bold', fontSize: 25, letterSpacing: -0.5, marginTop: 10 },
  summaryCopy: { fontSize: 12, lineHeight: 18, marginTop: 5 },
  summaryMetrics: { flexDirection: 'row', gap: 8, marginTop: 17 },
  summaryMetric: { flex: 1, minHeight: 96, borderRadius: 15, borderWidth: 1, padding: 11, gap: 5 },
  summaryValue: { fontFamily: 'Manrope-Bold', fontSize: 20 },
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
    marginHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    paddingRight: 48,
    position: 'relative',
  },
  saveButton: { position: 'absolute', top: 12, right: 12, zIndex: 1, padding: 5 },
  skeletonTitle: {
    marginBottom: spacing.sm,
  },
  skeletonLine: {
    marginBottom: spacing.xs,
  },
  footerSkeleton: {
    marginHorizontal: spacing.md,
    marginVertical: spacing.md,
  },
  title: {
    ...typographyPresets.h2,
    marginBottom: spacing.xs,
    fontFamily: 'Manrope-Bold',
  },
  body: {
    ...typographyPresets.body,
    fontFamily: 'Manrope-Regular',
    lineHeight: 22,
  },
  date: {
    ...typographyPresets.bodySmall,
    marginTop: spacing.sm,
  },
});
