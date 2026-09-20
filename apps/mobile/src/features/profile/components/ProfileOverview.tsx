import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ChevronRight,
  Briefcase,
  Pencil,
  ShieldCheck,
} from 'lucide-react-native';
import { fontFamilies } from '@dentsocia/ui-tokens';
import type { UserProfile } from '../../../services/profileApi';
import { useTheme } from '../../../store/useThemeStore';
import { Badge } from '../../../components/Badge';
interface Props {
  profile: UserProfile;
  onEdit: () => void;
  onCareer: () => void;
}
export function ProfileOverview({ profile, onEdit, onCareer }: Props) {
  const { colors } = useTheme();
  const p = profile.showcase;
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.identity}>
        {p.avatarUrl ? (
          <Image source={{ uri: p.avatarUrl }} style={styles.portrait} />
        ) : (
          <View
            style={[
              styles.portrait,
              styles.placeholder,
              { backgroundColor: colors.iceBg },
            ]}
          >
            <Text style={[styles.initial, { color: colors.accentBlue }]}>
              {p.displayName.slice(0, 2).toLocaleUpperCase('tr')}
            </Text>
          </View>
        )}
        <View style={styles.info}>
          <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>
            MESLEKİ PROFİL
          </Text>
          <Text style={[styles.name, { color: colors.textPrimary }]}>
            {p.displayName}
          </Text>
          <Text style={[styles.title, { color: colors.textSecondary }]}>
            {p.title}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {[p.city, p.workplace].filter(Boolean).join(' · ')}
          </Text>
          {profile.kycLevel >= 1 ? (
            <View style={styles.verified}>
              <ShieldCheck size={15} color={colors.success} />
              <Text style={[styles.meta, { color: colors.success }]}>
                Kimlik doğrulandı
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onEdit}
        style={[styles.edit, { borderColor: colors.border }]}
      >
        <Pencil size={16} color={colors.accentBlue} />
        <Text style={[styles.editText, { color: colors.accentBlue }]}>
          Profili düzenle
        </Text>
      </TouchableOpacity>
      {p.bio ? (
        <View style={styles.section}>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>
            Hakkımda
          </Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {p.bio}
          </Text>
        </View>
      ) : null}
      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          Çalışma alanlarım
        </Text>
        {p.specialties.length ? (
          p.specialties.map((tag, index) => (
            <View
              key={tag}
              style={[styles.specialty, { borderBottomColor: colors.border }]}
            >
              <Text style={[styles.number, { color: colors.accentBlue }]}>
                {String(index + 1).padStart(2, '0')}
              </Text>
              <Text
                style={[styles.specialtyText, { color: colors.textPrimary }]}
              >
                {tag}
              </Text>
            </View>
          ))
        ) : (
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Uzmanlık alanlarını profiline ekleyebilirsin.
          </Text>
        )}
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onCareer}
        style={[styles.row, { borderColor: colors.border }]}
      >
        <Briefcase size={23} color={colors.accentBlue} />
        <View style={styles.info}>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>
            Kariyer ve deneyim
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            Çalışma tercihlerin ve mesleki geçmişin
          </Text>
        </View>
        <ChevronRight size={19} color={colors.textSecondary} />
      </TouchableOpacity>
      {profile.career.openToWork ? (
        <Badge label="İş fırsatlarına açık" variant="blue" />
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onEdit}
        style={[styles.row, { borderColor: colors.border }]}
      >
        <View style={styles.info}>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>
            Referanslar ve bağlantılar
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            Referanslarını ve kurum bağlantını yönet
          </Text>
        </View>
        <ChevronRight size={19} color={colors.textSecondary} />
      </TouchableOpacity>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  identity: { flexDirection: 'row', gap: 17, marginTop: 10, marginBottom: 22 },
  portrait: { width: 91, height: 112, borderRadius: 7 },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fontFamilies.bold, fontSize: 26 },
  info: { flex: 1 },
  eyebrow: {
    fontFamily: fontFamilies.semibold,
    fontSize: 9,
    letterSpacing: 1,
    marginBottom: 8,
  },
  name: {
    fontFamily: fontFamilies.bold,
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.8,
  },
  title: {
    fontFamily: fontFamilies.medium,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 5,
  },
  meta: { fontSize: 11, lineHeight: 18 },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },
  edit: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  editText: { fontFamily: fontFamilies.bold, fontSize: 12 },
  section: { marginTop: 28 },
  heading: { fontFamily: fontFamilies.bold, fontSize: 16, marginBottom: 8 },
  body: { fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 23 },
  specialty: {
    flexDirection: 'row',
    gap: 15,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  number: { fontSize: 11, fontFamily: fontFamilies.semibold },
  specialtyText: { flex: 1, fontSize: 13, fontFamily: fontFamilies.medium },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderTopWidth: 1,
    paddingVertical: 20,
    marginTop: 22,
  },
});
