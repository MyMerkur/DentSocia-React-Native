import { ProfileOverview } from '../components/ProfileOverview';
import { ModalShell } from '../../../components/ModalShell';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { spacing, typography } from '@dentsocia/ui-tokens';
import { useTheme } from '../../../store/useThemeStore';
import { BrandSpinner } from '../../../components/BrandSpinner';
import { getMe, type UserProfile } from '../../../services/profileApi';
import { ShowcaseTab } from '../components/ShowcaseTab';
import { CareerTab } from '../components/CareerTab';
import { getFeed, type CaseItem } from '../../../services/caseApi';
import { ProfileCvModal } from '../components/ProfileCvModal';

type ProfileTab = 'showcase' | 'career';
type PublicTab = 'posts' | 'about' | 'catalog';

export function ProfileScreen() {
  const { colors } = useTheme();
  const [editing, setEditing] = useState(false);
  const [cvVisible, setCvVisible] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeEditTab, setActiveEditTab] = useState<ProfileTab>('showcase');
  const [activePublicTab, setActivePublicTab] = useState<PublicTab>('posts');
  const [casePosts, setCasePosts] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMe()
      .then(setProfile)
      .catch(err => setError(getApiErrorMessage(err, 'Profil yüklenemedi')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!profile?.id) return;
    getFeed().then(page => setCasePosts(page.cases.filter(item => item.author.id === profile.id))).catch(() => setCasePosts([]));
  }, [profile?.id]);

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <BrandSpinner />
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.danger }}>
          {error ?? 'Profil yüklenemedi'}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ProfileOverview
        profile={profile}
        showDetails={activePublicTab === 'about'}
        onEdit={() => {
          setActiveEditTab('showcase');
          setEditing(true);
        }}
        onCareer={() => {
          setActiveEditTab('career');
          setEditing(true);
        }}
        onCv={() => setCvVisible(true)}
      >
        <View style={[styles.publicTabs, { backgroundColor: colors.surfaceElevated }]}>
          {([['posts', 'Paylaşımlar'], ['about', 'Hakkında'], ['catalog', 'Katalog']] as const).map(([key,label]) => (
            <TouchableOpacity key={key} accessibilityRole="tab" accessibilityState={{selected: activePublicTab === key}} onPress={() => setActivePublicTab(key)} style={[styles.publicTab, activePublicTab === key && {backgroundColor: colors.surface, borderRadius: 10}]}>
              <Text style={[styles.publicTabText,{color: activePublicTab === key ? colors.accentBlue : colors.textSecondary}]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {activePublicTab === 'posts' ? (
          casePosts.length ? <View style={styles.postGrid}>{casePosts.flatMap(post => post.images.slice(0,1).map(image => <View key={post.id} style={[styles.postTile,{backgroundColor:colors.surfaceElevated}]}><Image source={{uri:image.url}} style={styles.postPhoto}/><Text numberOfLines={1} style={[styles.postCaption,{color:colors.textPrimary}]}>{post.title}</Text></View>))}</View> : <View style={[styles.catalogCard,{backgroundColor:colors.surfaceElevated}]}><Text style={[styles.catalogTitle,{color:colors.textPrimary}]}>Henüz paylaşım yok</Text><Text style={[styles.catalogCopy,{color:colors.textSecondary}]}>Paylaştığın vakalar burada görüntülenecek.</Text></View>
        ) : null}
        {activePublicTab === 'catalog' ? <View style={[styles.catalogCard,{backgroundColor:colors.surfaceElevated}]}><Text style={[styles.catalogTitle,{color:colors.textPrimary}]}>Katalog yakında</Text><Text style={[styles.catalogCopy,{color:colors.textSecondary}]}>Mesleki ürün ve hizmet vitrini hazırlanıyor.</Text></View> : null}
      </ProfileOverview>
      <ModalShell visible={editing} onClose={() => setEditing(false)}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setEditing(false)}
        >
          <Text style={[styles.back, { color: colors.accentBlue }]}>
            ← Profilim
          </Text>
        </TouchableOpacity>
        <View style={[styles.tabBar, { borderBottomColor: colors.border, backgroundColor: colors.surfaceElevated, borderRadius: 14, padding: 4, marginBottom: 10 }]}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeEditTab === 'showcase' && {
                borderBottomColor: colors.accentGold,
                backgroundColor: colors.surface,
                borderRadius: 11,
              },
            ]}
            onPress={() => setActiveEditTab('showcase')}
          >
            <Text
              style={[
                styles.tabText,
                { color: colors.textSecondary },
                activeEditTab === 'showcase' && {
                  color: colors.accentGold,
                  fontWeight: typography.weights.semibold,
                },
              ]}
            >
              Vitrin
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeEditTab === 'career' && {
                borderBottomColor: colors.accentGold,
                backgroundColor: colors.surface,
                borderRadius: 11,
              },
            ]}
            onPress={() => setActiveEditTab('career')}
          >
            <Text
              style={[
                styles.tabText,
                { color: colors.textSecondary },
                activeEditTab === 'career' && {
                  color: colors.accentGold,
                  fontWeight: typography.weights.semibold,
                },
              ]}
            >
              Kariyer
            </Text>
          </TouchableOpacity>
        </View>

        {activeEditTab === 'showcase' ? (
          <ShowcaseTab profile={profile} onUpdated={setProfile} />
        ) : (
          <CareerTab profile={profile} onUpdated={setProfile} />
        )}
      </ModalShell>
      <ProfileCvModal visible={cvVisible} profile={profile} onClose={() => setCvVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  back: { fontSize: 13, paddingVertical: 14 },
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 0,
  },
  publicTabs: { flexDirection: 'row', borderRadius: 14, padding: 4, marginBottom: 14 },
  publicTab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  publicTabText: { fontFamily: 'Manrope-Bold', fontSize: 11 },
  postGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 7 },
  postTile: { width: '31.5%', borderRadius: 12, overflow: 'hidden', marginBottom: 5 },
  postPhoto: { width: '100%', height: 108 },
  postCaption: { fontFamily: 'Manrope-Bold', fontSize: 9, padding: 6 },
  catalogCard: { borderRadius: 15, padding: 16, marginTop: 4 },
  catalogTitle: { fontFamily: 'Manrope-Bold', fontSize: 14 },
  catalogCopy: { fontFamily: 'Manrope-Regular', fontSize: 11, marginTop: 5, lineHeight: 17 },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 0,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
    fontFamily: 'Manrope-Bold',
  },
});
