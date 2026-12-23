import type { ComponentType } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  Bell,
  KeyRound,
  EyeOff,
  Palette,
  UserRound,
  Bookmark,
  Briefcase,
  ChevronRight,
  CreditCard,
  GraduationCap,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Target,
  Ticket,
} from "lucide-react-native";
import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme, useThemeStore } from "../../../store/useThemeStore";
import { logout } from "../../../services/authApi";
import { useSettingsProfileStore } from "../settingsProfileStore";
import { confirmDeleteAccount } from "../accountActions";
import { THEME_LABELS } from "./ThemeModal";
import { SettingsScaffold } from "./SettingsScaffold";

type SheetKey = "account" | "password" | "privacy" | "theme" | "kyc" | "notifications" | "savedSearch" | "announcements" | "matches" | "subscription" | "courses" | "events" | "business" | "admin";

// Satır anahtarı → Ayarlar yığınındaki sayfa adı (bkz. SettingsNavigator).
const PAGE_NAMES: Record<SheetKey, string> = {
  account: "SettingsAccount",
  password: "SettingsPassword",
  privacy: "SettingsPrivacy",
  theme: "SettingsTheme",
  kyc: "SettingsKyc",
  notifications: "SettingsNotifications",
  savedSearch: "SettingsSavedSearch",
  announcements: "SettingsAnnouncements",
  matches: "SettingsMatches",
  subscription: "SettingsSubscription",
  courses: "SettingsCourses",
  events: "SettingsEvents",
  business: "SettingsBusiness",
  admin: "SettingsAdmin",
};

interface RowSpec {
  key: SheetKey;
  label: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  value?: string;
}

// Figma O13 · Ayarlar. AÇIK ENGEL: "Yardım ve destek" ile "Kullanım koşulları ve KVKK" satırları için depoda
// onaylı içerik / URL / destek adresi yok; hukuki metin uydurmamak için eklenmedi (içerik gelince buraya eklenir).
// Ayarlar ana sayfası: modal değil, gezinme yığınında (stack) bir sayfa. Her satır yeni bir sayfa açar.
export function SettingsHome() {
  const { colors } = useTheme();
  const navigation = useNavigation<{ navigate: (name: string) => void; goBack: () => void }>();
  const profile = useSettingsProfileStore((state) => state.profile);
  const onClose = () => navigation.goBack();
  const openPage = (key: SheetKey) => navigation.navigate(PAGE_NAMES[key]);
  const themePreference = useThemeStore((state) => state.preference);
  if (!profile) return null;
  const isEmployer = (EMPLOYER_ROLES as readonly string[]).includes(profile.role);

  // Figma O13 sırası: Hesap bilgileri, Doğrulama, Bildirimler, Gizlilik, Tema, Kayıtlı aramalarım, Duyurular.
  const main: RowSpec[] = [
    { key: "account", label: "Hesap bilgileri", icon: UserRound },
    { key: "password", label: "Şifre değiştir", icon: KeyRound },
    { key: "kyc", label: "Doğrulama ve belgeler", icon: ShieldCheck, value: profile.kycLevel >= 1 ? `Seviye ${profile.kycLevel}` : "Belgeni yükle" },
    { key: "notifications", label: "Bildirimler", icon: Bell },
    { key: "privacy", label: "Gizlilik ve görünürlük", icon: EyeOff },
    { key: "theme", label: "Tema", icon: Palette, value: THEME_LABELS[themePreference] },
    { key: "savedSearch", label: "Kayıtlı aramalarım", icon: Bookmark },
    { key: "announcements", label: "Duyurular", icon: Megaphone },
  ];
  // Figma'da olmayan ama üründe geçerli özellikler: ana listeyi bozmamak için ayrı grupta.
  const more: RowSpec[] = [
    { key: "matches", label: "Eşleşmelerim", icon: Target },
    { key: "subscription", label: "Aboneliğim", icon: CreditCard },
    { key: "courses", label: "Kurslar", icon: GraduationCap },
    { key: "events", label: "Etkinlikler", icon: Ticket },
    ...(isEmployer ? [{ key: "business" as const, label: "İşletme", icon: Briefcase }] : []),
    ...(profile.isAdmin ? [{ key: "admin" as const, label: "Yönetici paneli", icon: ShieldAlert }] : []),
  ];

  function renderGroup(rows: RowSpec[]) {
    return (
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {rows.map((row, index) => {
          const Icon = row.icon;
          return (
            <Pressable
              key={row.key}
              onPress={() => openPage(row.key)}
              style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
              accessibilityRole="button"
            >
              <Icon size={18} color={colors.textPrimary} />
              <Text style={[styles.label, { color: colors.textPrimary }]}>{row.label}</Text>
              {row.value ? <Text style={[styles.value, { color: colors.textSecondary }]}>{row.value}</Text> : null}
              <ChevronRight size={16} color={colors.textTertiary} />
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <>
      <SettingsScaffold visible title="Ayarlar" onClose={onClose}>
        {renderGroup(main)}
        <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>DİĞER ÖZELLİKLER</Text>
        {renderGroup(more)}
        <Pressable onPress={() => { onClose(); logout(); }} style={[styles.logout, { backgroundColor: colors.surface }]} accessibilityRole="button">
          <Text style={[styles.logoutText, { color: colors.textPrimary }]}>Çıkış yap</Text>
        </Pressable>
        <Pressable onPress={confirmDeleteAccount} style={styles.delete} accessibilityRole="button">
          <Text style={[styles.deleteText, { color: colors.danger }]}>Hesabımı sil</Text>
        </Pressable>
      </SettingsScaffold>

    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  label: { flex: 1, fontSize: 14, fontWeight: "600" },
  value: { fontSize: 12 },
  groupLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginTop: spacing.lg, marginBottom: spacing.sm, marginLeft: 4 },
  logout: { marginTop: spacing.lg, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  logoutText: { fontSize: 14, fontWeight: "700" },
  delete: { alignItems: "center", paddingVertical: spacing.md },
  deleteText: { fontSize: 13, fontWeight: "600" },
});
