import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Users,
  GraduationCap,
  Ticket,
  ChevronRight,
} from 'lucide-react-native';
import { EMPLOYER_ROLES } from '@dentsocia/shared-constants';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { useTheme } from '../../../store/useThemeStore';
import { getMe, type UserProfile } from '../../../services/profileApi';
import { HubsScreen } from '../../hubs/screens/HubsScreen';
import { CoursesModal } from '../../courses/components/CoursesModal';
import { EventsModal } from '../../events/components/EventsModal';
import { ModalShell } from '../../../components/ModalShell';
export function DiscoverScreen() {
  const { colors } = useTheme();
  const [section, setSection] = useState<'hubs' | 'courses' | 'events' | null>(
    null,
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  useEffect(() => {
    getMe()
      .then(setProfile)
      .catch(() => undefined);
  }, []);
  const isEmployer = profile
    ? (EMPLOYER_ROLES as readonly string[]).includes(profile.role)
    : false;
  return (
    <View style={[styles.page, { backgroundColor: colors.surface }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
          DENTSOCIA / KEŞFET
        </Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Mesleğinin çevresinde.
        </Text>
        <Text style={[styles.lead, { color: colors.textSecondary }]}>
          Topluluklara katıl, yeni şeyler öğren, meslektaşlarınla bir araya gel.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setSection('hubs')}
          style={[styles.feature, { backgroundColor: colors.iceBg }]}
        >
          <Users size={30} color={colors.accentBlue} />
          <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>
            Aynı merak.{'\n'}Yeni bağlantılar.
          </Text>
          <Text style={[styles.lead, { color: colors.textSecondary }]}>
            Deneyimlerinizi topluluklarda paylaşın.
          </Text>
          <Text style={[styles.link, { color: colors.accentBlue }]}>
            Toplulukları keşfet ↗
          </Text>
        </TouchableOpacity>
        {(
          [
            {
              key: 'courses',
              title: 'Mesleki eğitimler',
              sub: 'Kursların, eğitmenler ve sertifikaların',
              Icon: GraduationCap,
            },
            {
              key: 'events',
              title: 'Etkinlikler',
              sub: 'Mesleki buluşmalar ve biletlerin',
              Icon: Ticket,
            },
          ] as const
        ).map(({ key, title, sub, Icon }) => (
          <TouchableOpacity
            key={key}
            accessibilityRole="button"
            onPress={() => setSection(key)}
            style={[styles.row, { borderBottomColor: colors.border }]}
          >
            <Icon size={23} color={colors.accentBlue} />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                {title}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {sub}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ModalShell visible={section === 'hubs'} onClose={() => setSection(null)}>
        <TouchableOpacity
          onPress={() => setSection(null)}
          accessibilityRole="button"
        >
          <Text style={[styles.back, { color: colors.accentBlue }]}>
            ← Keşfet
          </Text>
        </TouchableOpacity>
        <HubsScreen />
      </ModalShell>
      <CoursesModal
        visible={section === 'courses'}
        onClose={() => setSection(null)}
        isInstructor={(profile?.kycLevel ?? 0) >= 4}
      />
      <EventsModal
        visible={section === 'events'}
        onClose={() => setSection(null)}
        isOrganizer={isEmployer && (profile?.kycLevel ?? 0) >= 3}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: 20, paddingBottom: 32 },
  eyebrow: {
    fontFamily: fontFamilies.semibold,
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 12,
  },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 28,
    letterSpacing: -0.8,
    lineHeight: 36,
  },
  lead: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    lineHeight: 22,
    marginTop: 10,
  },
  feature: { padding: 24, borderRadius: 8, marginVertical: 25 },
  featureTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 28,
    lineHeight: 36,
    marginTop: 20,
    letterSpacing: -0.7,
  },
  link: { fontFamily: fontFamilies.bold, fontSize: 12, marginTop: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 22,
    borderBottomWidth: 1,
  },
  rowBody: { flex: 1 },
  rowTitle: { fontFamily: fontFamilies.bold, fontSize: 15 },
  meta: { fontSize: 11, lineHeight: 18, marginTop: 6 },
  back: {
    fontFamily: fontFamilies.semibold,
    fontSize: 13,
    paddingVertical: 14,
  },
});
