import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bookmark, Bell, Search, SlidersHorizontal, BriefcaseBusiness, Clock3, UsersRound, ChevronRight } from 'lucide-react-native';
import { EMPLOYER_ROLES } from '@dentsocia/shared-constants';
import {
  iconSizes,
  iconStrokeWidth,
  spacing,
  typography,
} from '@dentsocia/ui-tokens';
import { useAuthStore } from '../../../store/useAuthStore';
import { JobListTab } from '../components/JobListTab';
import { MyApplicationsTab } from '../components/MyApplicationsTab';
import { MyPostingsTab } from '../components/MyPostingsTab';
import { SavedSearchModal } from '../components/SavedSearchModal';
import { JobSwipeTab } from '../../matching/components/JobSwipeTab';
import { useTheme } from '../../../store/useThemeStore';
import { getMyJobs, getMyApplications, type JobItem, type MyApplicationItem } from '../../../services/jobApi';
import { Card } from '../../../components/Card';

type CareerTab = 'jobs' | 'discover' | 'applications' | 'postings';

export function CareerScreen() {
  const { colors } = useTheme();
  const role = useAuthStore(state => state.user?.role);
  const isEmployer = role
    ? (EMPLOYER_ROLES as readonly string[]).includes(role)
    : false;
  const [activeTab, setActiveTab] = useState<CareerTab>('jobs');
  const [savedSearchVisible, setSavedSearchVisible] = useState(false);
  const [myJobs, setMyJobs] = useState<JobItem[]>([]);
  const [myApplications, setMyApplications] = useState<MyApplicationItem[]>([]);
  useEffect(() => {
    if (isEmployer) getMyJobs().then(setMyJobs).catch(() => undefined);
    else getMyApplications().then(setMyApplications).catch(() => undefined);
  }, [isEmployer]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.intro}>
        <Text style={[styles.kicker, { color: colors.textSecondary }]}>DENTSOCIA  /  KARİYER</Text>
        <View style={styles.titleRow}>
          <Text style={[styles.introTitle, { color: colors.textPrimary }]}>İlanlar</Text>
          <TouchableOpacity accessibilityLabel="İlan bildirimleri" style={[styles.roundAction, { backgroundColor: colors.surfaceElevated }]}>
            <Bell size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <Text style={[styles.introCopy, { color: colors.textSecondary }]}>
          Çalışma koşullarını incele. Sana uygun pozisyona başvur.
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.todayStats}>
          {(isEmployer ? [
            { label: 'Açık ilan', value: String(myJobs.filter(job => job.status === 'open').length), Icon: BriefcaseBusiness },
            { label: 'Başvuru', value: String(myApplications.length), Icon: UsersRound },
            { label: 'İlanlarım', value: String(myJobs.length), Icon: Clock3 },
          ] : [
            { label: 'Yeni ilan', value: 'Bugün', Icon: BriefcaseBusiness },
            { label: 'Başvurum', value: String(myApplications.length), Icon: Clock3 },
            { label: 'Kaydedilen', value: '—', Icon: Bookmark },
          ]).map(({ label, value, Icon }) => <Card key={label} style={styles.statCard}><Icon size={16} color={colors.accentBlue}/><Text style={[styles.statValue,{color:colors.textPrimary}]}>{value}</Text><Text style={[styles.statLabel,{color:colors.textSecondary}]}>{label}</Text></Card>)}
        </ScrollView>
        <View style={styles.sectionTitleRow}><Text style={[styles.sectionTitle,{color:colors.textPrimary}]}>{isEmployer ? 'Başvurularını takip et' : 'Sana uygun ilanlar'}</Text><ChevronRight size={17} color={colors.accentBlue}/></View>
        <TouchableOpacity accessibilityRole="button" style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={17} color={colors.textSecondary} />
          <Text style={[styles.searchLabel, { color: colors.textTertiary }]}>Pozisyon, klinik veya ilçe</Text>
          <SlidersHorizontal size={17} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
      {!isEmployer ? (
        <TouchableOpacity
          style={styles.savedSearchButton}
          onPress={() => setSavedSearchVisible(true)}
          accessibilityLabel="Kayıtlı Aramalarım"
        >
          <Bookmark
            size={iconSizes.sm}
            color={colors.accentGold}
            strokeWidth={iconStrokeWidth}
          />
          <Text
            style={[styles.savedSearchButtonText, { color: colors.accentGold }]}
          >
            Kayıtlı Aramalarım
          </Text>
        </TouchableOpacity>
      ) : null}
      <View style={[styles.tabBar, { borderBottomColor: colors.border, backgroundColor: colors.surfaceElevated }]}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'jobs' && { backgroundColor: colors.surface },
          ]}
          onPress={() => setActiveTab('jobs')}
        >
          <Text
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              activeTab === 'jobs' && {
                color: colors.accentGold,
                fontWeight: typography.weights.semibold,
              },
            ]}
          >
            İlanlar
          </Text>
        </TouchableOpacity>
        {!isEmployer ? (
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'discover' && {
                backgroundColor: colors.surface,
              },
            ]}
            onPress={() => setActiveTab('discover')}
          >
            <Text
              style={[
                styles.tabText,
                { color: colors.textSecondary },
                activeTab === 'discover' && {
                  color: colors.accentGold,
                  fontWeight: typography.weights.semibold,
                },
              ]}
            >
              Keşfet
            </Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'applications' && {
              backgroundColor: colors.surface,
            },
          ]}
          onPress={() => setActiveTab('applications')}
        >
          <Text
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              activeTab === 'applications' && {
                color: colors.accentGold,
                fontWeight: typography.weights.semibold,
              },
            ]}
          >
            Başvurularım
          </Text>
        </TouchableOpacity>
        {isEmployer ? (
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'postings' && {
              backgroundColor: colors.surface,
              },
            ]}
            onPress={() => setActiveTab('postings')}
          >
            <Text
              style={[
                styles.tabText,
                { color: colors.textSecondary },
                activeTab === 'postings' && {
                  color: colors.accentGold,
                  fontWeight: typography.weights.semibold,
                },
              ]}
            >
              İlanlarım
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {activeTab === 'jobs' ? <JobListTab /> : null}
      {activeTab === 'discover' && !isEmployer ? <JobSwipeTab /> : null}
      {activeTab === 'applications' ? <MyApplicationsTab /> : null}
      {activeTab === 'postings' && isEmployer ? <MyPostingsTab /> : null}
      {!isEmployer ? (
        <SavedSearchModal
          visible={savedSearchVisible}
          onClose={() => setSavedSearchVisible(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  kicker: { fontSize: 10, letterSpacing: 1.1, fontFamily: 'Manrope-Bold' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  roundAction: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  introTitle: { fontSize: 28, fontFamily: 'Manrope-Bold', letterSpacing: -0.8 },
  introCopy: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  searchBox: { minHeight: 44, borderWidth: 1, borderRadius: 13, marginTop: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 9 },
  searchLabel: { flex: 1, fontSize: 12 },
  todayStats: { gap: 9, paddingVertical: 13 },
  statCard: { minWidth: 105, paddingVertical: 12, paddingHorizontal: 13, borderRadius: 15, gap: 5 },
  statValue: { fontFamily: 'Manrope-Bold', fontSize: 17 },
  statLabel: { fontSize: 10 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, paddingBottom: 10 },
  sectionTitle: { fontFamily: 'Manrope-Bold', fontSize: 15 },
  container: {
    flex: 1,
  },
  savedSearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignSelf: 'flex-end',
  },
  savedSearchButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 0,
    marginHorizontal: 16,
    marginBottom: 6,
    padding: 4,
    borderRadius: 14,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 11,
    borderBottomWidth: 0,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    fontFamily: 'Manrope-Bold',
  },
});
