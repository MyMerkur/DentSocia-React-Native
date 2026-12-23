import { useCallback, useEffect, useState } from "react";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BadgeCheck, Bookmark, Settings } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { BrandSpinner } from "../../../components/BrandSpinner";
import { TopWash } from "../../../components/TopWash";
import { Button } from "../../../components/Button";
import { getMe, type UserProfile } from "../../../services/profileApi";
import { ShowcaseTab } from "../components/ShowcaseTab";
import { CareerTab } from "../components/CareerTab";
import { PostsTab } from "../components/PostsTab";
import { useSettingsProfileStore } from "../../settings/settingsProfileStore";
import { SavedCasesModal } from "../../cases/components/SavedCasesModal";
import { useAuthStore } from "../../../store/useAuthStore";
import { ROLE_LABELS, type UserRole } from "../../auth/roleLabels";

type ProfileTab = "posts" | "showcase" | "career";

const TABS: { key: ProfileTab; label: string }[] = [
  { key: "posts", label: "Paylaşımlar" },
  { key: "showcase", label: "Vitrin" },
  { key: "career", label: "Kariyer" },
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

// Figma H14 · Profil — gradient üst, büyük avatar, ad + doğrulama rozeti, "unvan · şehir · yıl"
// satırı ve hap sekmeler. Dişli ikonu yan menüyü (Abonelik, Kurslar, Ayarlar…) açar.
export function ProfileScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const sessionUser = useAuthStore((state) => state.user);
  const navigation = useNavigation<{ navigate: (name: string) => void }>();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>("posts");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedVisible, setSavedVisible] = useState(false);

  function loadProfile() {
    setLoading(true);
    setError(null);
    Promise.race<UserProfile>([
      getMe(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Profil isteği zaman aşımına uğradı")), 8000)),
    ])
      .then(setProfile)
      .catch((err) => setError(getApiErrorMessage(err, "Profil yüklenemedi")))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadProfile();
    // Initial profile fetch only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openSettings() {
    if (!profile) return;
    useSettingsProfileStore.getState().setProfile(profile);
    navigation.navigate("Settings");
  }

  // Ayarlar sayfalarında profil güncellenmiş olabilir: geri dönünce yansıt.
  useFocusEffect(
    useCallback(() => {
      const shared = useSettingsProfileStore.getState().profile;
      if (shared) setProfile(shared);
    }, []),
  );

  const gear = (
    <View style={[styles.topButtons, { top: insets.top + spacing.sm }]}>
      <Pressable
        onPress={() => setSavedVisible(true)}
        style={[styles.topButton, { backgroundColor: colors.surface }]}
        accessibilityRole="button"
        accessibilityLabel="Kaydedilenler"
      >
        <Bookmark size={18} color={colors.textPrimary} />
      </Pressable>
      <Pressable
        onPress={openSettings}
        style={[styles.topButton, { backgroundColor: colors.surface }]}
        accessibilityRole="button"
        accessibilityLabel="Ayarlar"
      >
        <Settings size={18} color={colors.textPrimary} />
      </Pressable>
      <SavedCasesModal visible={savedVisible} onClose={() => setSavedVisible(false)} />
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <BrandSpinner />
      </View>
    );
  }

  const roleLabel = ROLE_LABELS[(profile?.role ?? sessionUser?.role) as UserRole] ?? "";
  const displayName = profile?.showcase.displayName || sessionUser?.email || "";

  if (error || !profile) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <TopWash />
        {gear}
        <View style={[styles.hero, { paddingTop: insets.top + 56 }]}>
          <View style={[styles.avatar, { backgroundColor: colors.accentBlue }]}>
            <Text style={styles.avatarText}>{initialsOf(displayName)}</Text>
          </View>
          <Text style={[styles.name, { color: colors.textPrimary }]}>{displayName}</Text>
          {roleLabel ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{roleLabel}</Text> : null}
        </View>
        <View style={[styles.errorCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>Profil yüklenemedi</Text>
          <Text style={[styles.errorBody, { color: colors.textSecondary }]}>{error ?? "Bir sorun oluştu."}</Text>
          <Button label="Tekrar dene" onPress={loadProfile} style={styles.retry} />
        </View>
      </View>
    );
  }

  const { showcase, career } = profile;
  const verified = showcase.isVerifiedOrg || profile.kycLevel > 0;
  const subtitle = [showcase.title || roleLabel, showcase.city, career.experienceYears != null ? `${career.experienceYears} yıl` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TopWash />
      {gear}
      <View style={[styles.hero, { paddingTop: insets.top + 56 }]}>
        {showcase.avatarUrl ? (
          <Image source={{ uri: showcase.avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, { backgroundColor: colors.accentBlue }]}>
            <Text style={styles.avatarText}>{initialsOf(showcase.displayName)}</Text>
          </View>
        )}
        <View style={styles.heroText}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>{showcase.displayName}</Text>
            {verified ? <BadgeCheck size={16} color={colors.accentBlue} /> : null}
          </View>
          {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
      </View>

      <View style={styles.tabRow}>
        {TABS.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.pill, { backgroundColor: active ? colors.textPrimary : colors.surface, borderColor: colors.border }]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.pillText, { color: active ? colors.background : colors.textPrimary }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === "posts" ? <PostsTab userId={profile.id} /> : null}
      {activeTab === "showcase" ? <ShowcaseTab profile={profile} onUpdated={setProfile} /> : null}
      {activeTab === "career" ? <CareerTab profile={profile} onUpdated={setProfile} /> : null}

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  topButtons: { position: "absolute", right: spacing.md, zIndex: 2, flexDirection: "row", gap: 8 },
  topButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  hero: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: spacing.md },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 22, fontWeight: "800" },
  heroText: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: 20, fontWeight: "800", flexShrink: 1 },
  subtitle: { fontSize: 12, marginTop: 3 },
  tabRow: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.md, marginTop: spacing.md, marginBottom: spacing.sm },
  pill: { paddingHorizontal: 16, height: 34, borderRadius: 17, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  pillText: { fontSize: 13, fontWeight: "600" },
  errorCard: { alignItems: "center", borderRadius: 16, padding: spacing.lg, margin: spacing.md },
  errorTitle: { fontSize: 16, fontWeight: "800" },
  errorBody: { fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 4 },
  retry: { marginTop: spacing.md },
});
