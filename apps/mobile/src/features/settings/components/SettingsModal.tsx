import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BellRing, ChevronRight, CreditCard, LogOut, ShieldCheck, Trash2, UserRound } from 'lucide-react-native';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { ModalShell } from '../../../components/ModalShell';
import type { UserProfile } from '../../../services/profileApi';
import { useTheme } from '../../../store/useThemeStore';

type SettingsModalProps = {
  visible: boolean;
  profile: UserProfile;
  onClose: () => void;
  onProfile: () => void;
  onVerification: () => void;
  onSubscription: () => void;
  onNotificationPreferences: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
};

export function SettingsModal({ visible, profile, onClose, onProfile, onVerification, onSubscription, onNotificationPreferences, onLogout, onDeleteAccount }: SettingsModalProps) {
  const { colors } = useTheme();
  const rows = [
    { label: 'Profil bilgileri', detail: 'Profilini ve mesleki bilgilerini yönet', Icon: UserRound, onPress: onProfile },
    { label: 'Kimlik doğrulama', detail: 'Hesap doğrulama durumunu görüntüle', Icon: ShieldCheck, onPress: onVerification },
    { label: 'Abonelik', detail: 'Planını ve ödeme bilgilerini yönet', Icon: CreditCard, onPress: onSubscription },
    { label: 'Bildirim ayarları', detail: 'Hangi bildirimleri alacağını seç', Icon: BellRing, onPress: onNotificationPreferences },
  ];
  return (
    <ModalShell visible={visible} onClose={onClose}>
      <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.back}>
        <Text style={[styles.backText, { color: colors.accentBlue }]}>← Geri</Text>
      </TouchableOpacity>
      <Text style={[styles.kicker, { color: colors.textSecondary }]}>HESAP</Text>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Ayarlar</Text>
      <View style={[styles.identity, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: colors.iceBg }]}>
          <Text style={[styles.avatarText, { color: colors.accentBlue }]}>{profile.showcase.displayName.slice(0, 1).toLocaleUpperCase('tr')}</Text>
        </View>
        <View style={styles.identityCopy}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.textPrimary }]}>{profile.showcase.displayName}</Text>
          <Text numberOfLines={1} style={[styles.detail, { color: colors.textSecondary }]}>{profile.showcase.title || profile.role}</Text>
        </View>
      </View>
      <Text style={[styles.section, { color: colors.textSecondary }]}>HESAP YÖNETİMİ</Text>
      {rows.map(({ label, detail, Icon, onPress }) => (
        <TouchableOpacity key={label} accessibilityRole="button" onPress={onPress} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.iconBox, { backgroundColor: colors.iceBg }]}><Icon size={19} color={colors.accentBlue} /></View>
          <View style={styles.rowCopy}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{label}</Text>
            <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>
          </View>
          <ChevronRight size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      ))}
      <Text style={[styles.section, styles.accountSection, { color: colors.textSecondary }]}>OTURUM</Text>
      <TouchableOpacity accessibilityRole="button" onPress={onLogout} style={[styles.actionRow, { borderColor: colors.border }]}>
        <LogOut size={18} color={colors.textPrimary} />
        <Text style={[styles.actionText, { color: colors.textPrimary }]}>Çıkış yap</Text>
        <ChevronRight size={18} color={colors.textTertiary} />
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={onDeleteAccount} style={[styles.actionRow, { borderColor: colors.border }]}>
        <Trash2 size={18} color={colors.danger} />
        <Text style={[styles.actionText, { color: colors.danger }]}>Hesabımı sil</Text>
        <ChevronRight size={18} color={colors.textTertiary} />
      </TouchableOpacity>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  back: { paddingVertical: 12, alignSelf: 'flex-start' },
  backText: { fontFamily: fontFamilies.semibold, fontSize: 13 },
  kicker: { fontFamily: fontFamilies.semibold, fontSize: 10, letterSpacing: 1.1, marginTop: 16 },
  title: { fontFamily: fontFamilies.bold, fontSize: 30, letterSpacing: -0.7, marginTop: 6, marginBottom: 20 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14 },
  avatar: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fontFamilies.bold, fontSize: 18 },
  identityCopy: { flex: 1 },
  name: { fontFamily: fontFamilies.bold, fontSize: 14 },
  detail: { fontFamily: fontFamilies.regular, fontSize: 11, lineHeight: 17, marginTop: 3 },
  section: { fontFamily: fontFamilies.semibold, fontSize: 10, letterSpacing: 0.8, marginTop: 28, marginBottom: 9 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderRadius: 15, padding: 12, marginBottom: 9 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1 },
  rowTitle: { fontFamily: fontFamilies.semibold, fontSize: 13 },
  accountSection: { marginTop: 20 },
  actionRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  actionText: { flex: 1, fontFamily: fontFamilies.semibold, fontSize: 13 },
});
