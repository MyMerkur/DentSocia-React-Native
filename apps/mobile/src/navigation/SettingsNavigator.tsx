import type { ReactNode } from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { PageModeProvider } from "../components/PageMode";
import { useTheme } from "../store/useThemeStore";
import type { UserProfile } from "../services/profileApi";
import { useSettingsProfileStore } from "../features/settings/settingsProfileStore";
import { SettingsHome } from "../features/settings/components/SettingsHome";
import { AccountInfoModal } from "../features/settings/components/AccountInfoModal";
import { PasswordChangeModal } from "../features/settings/components/PasswordChangeModal";
import { PrivacyModal } from "../features/settings/components/PrivacyModal";
import { ThemeModal } from "../features/settings/components/ThemeModal";
import { NotificationSettingsModal } from "../features/settings/components/NotificationSettingsModal";
import { AnnouncementsModal } from "../features/settings/components/AnnouncementsModal";
import { KycModal } from "../features/kyc/components/KycModal";
import { SavedSearchModal } from "../features/jobs/components/SavedSearchModal";
import { MatchesModal } from "../features/matching/components/MatchesModal";
import { SubscriptionModal } from "../features/subscription/components/SubscriptionModal";
import { CoursesModal } from "../features/courses/components/CoursesModal";
import { EventsModal } from "../features/events/components/EventsModal";
import { BusinessModal } from "../features/business/components/BusinessModal";
import { AdminModal } from "../features/admin/components/AdminModal";

// Ayarlar bir modal değil, kendi gezinme yığınıdır: her satır yerel "push" geçişiyle yeni sayfa açar,
// geri dönüş de aynı şekilde (kenardan kaydırma dahil). Eski modal ekranlar "sayfa modunda" çizilir.
const Stack = createNativeStackNavigator();

interface PageContext {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  close: () => void;
}

function makePage(render: (context: PageContext) => ReactNode) {
  return function SettingsPage() {
    const navigation = useNavigation();
    const { colors } = useTheme();
    const profile = useSettingsProfileStore((state) => state.profile);
    const setProfile = useSettingsProfileStore((state) => state.setProfile);
    if (!profile) return null;
    return (
      <PageModeProvider>
        <View style={{ flex: 1, backgroundColor: colors.background }}>{render({ profile, setProfile, close: () => navigation.goBack() })}</View>
      </PageModeProvider>
    );
  };
}

const isEmployerRole = (profile: UserProfile) => (EMPLOYER_ROLES as readonly string[]).includes(profile.role);

// Ana sayfa da sayfa modunda çizilmeli; aksi halde içindeki iskelet gerçek bir modal açar ve ekran kilitlenir.
function SettingsHomePage() {
  const { colors } = useTheme();
  return (
    <PageModeProvider>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SettingsHome />
      </View>
    </PageModeProvider>
  );
}

const AccountPage = makePage(({ profile, setProfile, close }) => <AccountInfoModal visible onClose={close} profile={profile} onUpdated={setProfile} />);
const PasswordPage = makePage(({ profile, close }) => <PasswordChangeModal visible onClose={close} email={profile.email} />);
const PrivacyPage = makePage(({ profile, setProfile, close }) => <PrivacyModal visible onClose={close} profile={profile} onUpdated={setProfile} />);
const ThemePage = makePage(({ close }) => <ThemeModal visible onClose={close} />);
const KycPage = makePage(({ close }) => <KycModal visible onClose={close} />);
const NotificationsPage = makePage(({ close }) => <NotificationSettingsModal visible onClose={close} />);
const SavedSearchPage = makePage(({ close }) => <SavedSearchModal visible onClose={close} />);
const AnnouncementsPage = makePage(({ close }) => <AnnouncementsModal visible onClose={close} />);
const MatchesPage = makePage(({ close }) => <MatchesModal visible onClose={close} />);
const SubscriptionPage = makePage(({ close }) => <SubscriptionModal visible onClose={close} />);
const CoursesPage = makePage(({ profile, close }) => <CoursesModal visible onClose={close} isInstructor={profile.kycLevel >= 4} />);
const EventsPage = makePage(({ profile, close }) => <EventsModal visible onClose={close} isOrganizer={isEmployerRole(profile) && profile.kycLevel >= 3} />);
const BusinessPage = makePage(({ close }) => <BusinessModal visible onClose={close} />);
const AdminPage = makePage(({ close }) => <AdminModal visible onClose={close} />);

export function SettingsNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SettingsHome" component={SettingsHomePage} />
      <Stack.Screen name="SettingsAccount" component={AccountPage} />
      <Stack.Screen name="SettingsPassword" component={PasswordPage} />
      <Stack.Screen name="SettingsPrivacy" component={PrivacyPage} />
      <Stack.Screen name="SettingsTheme" component={ThemePage} />
      <Stack.Screen name="SettingsKyc" component={KycPage} />
      <Stack.Screen name="SettingsNotifications" component={NotificationsPage} />
      <Stack.Screen name="SettingsSavedSearch" component={SavedSearchPage} />
      <Stack.Screen name="SettingsAnnouncements" component={AnnouncementsPage} />
      <Stack.Screen name="SettingsMatches" component={MatchesPage} />
      <Stack.Screen name="SettingsSubscription" component={SubscriptionPage} />
      <Stack.Screen name="SettingsCourses" component={CoursesPage} />
      <Stack.Screen name="SettingsEvents" component={EventsPage} />
      <Stack.Screen name="SettingsBusiness" component={BusinessPage} />
      <Stack.Screen name="SettingsAdmin" component={AdminPage} />
    </Stack.Navigator>
  );
}
