import { useEffect, useState } from "react";
import { useRoute, type RouteProp } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bookmark } from "lucide-react-native";
import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { iconSizes, iconStrokeWidth, spacing } from "@dentsocia/ui-tokens";
import { useAuthStore } from "../../../store/useAuthStore";
import { JobListTab } from "../components/JobListTab";
import { MyApplicationsTab } from "../components/MyApplicationsTab";
import { MyPostingsTab } from "../components/MyPostingsTab";
import { SavedSearchModal } from "../components/SavedSearchModal";
import type { MainTabParamList } from "../../../navigation/MainTabNavigator";
import { JobSwipeTab } from "../../matching/components/JobSwipeTab";
import { useTheme } from "../../../store/useThemeStore";

type CareerTab = "jobs" | "discover" | "applications" | "postings";

// Figma H3 · İlanlar — büyük başlık + "Kayıtlı Aramalarım" ikonu. Keşfet/Başvurularım/İlanlarım
// Figma'da ayrı ekranlar; burada başlığın altında çip olarak duruyor (başvurular H6, ilanlarım K2).
export function CareerScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const role = useAuthStore((state) => state.user?.role);
  const isEmployer = role ? (EMPLOYER_ROLES as readonly string[]).includes(role) : false;
  const route = useRoute<RouteProp<MainTabParamList, "Jobs">>();
  const [activeTab, setActiveTab] = useState<CareerTab>(route.params?.tab ?? "jobs");

  // Bugün ekranındaki "Tümü" bağlantıları belirli bir sekmeyle gelir (ör. Başvurularım).
  useEffect(() => {
    if (route.params?.tab) {
      setActiveTab(route.params.tab);
    }
  }, [route.params?.tab]);
  const [savedSearchVisible, setSavedSearchVisible] = useState(false);

  const tabs: { key: CareerTab; label: string }[] = [{ key: "jobs", label: "İlanlar" }];
  if (!isEmployer) tabs.push({ key: "discover", label: "Keşfet" });
  tabs.push({ key: "applications", label: "Başvurularım" });
  if (isEmployer) tabs.push({ key: "postings", label: "İlanlarım" });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.titleRow, { paddingTop: insets.top + spacing.sm }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>İlanlar</Text>
        {!isEmployer ? (
          <Pressable
            onPress={() => setSavedSearchVisible(true)}
            style={[styles.roundButton, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Kayıtlı Aramalarım"
          >
            <Bookmark size={iconSizes.sm} color={colors.textPrimary} strokeWidth={iconStrokeWidth} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.segmentRow}>
        {tabs.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <Pressable key={tab.key} onPress={() => setActiveTab(tab.key)} style={styles.segment} accessibilityRole="button">
              <Text style={[styles.segmentText, { color: active ? colors.accentGold : colors.textSecondary }, active && styles.segmentActive]}>
                {tab.label}
              </Text>
              <View style={[styles.segmentBar, { backgroundColor: active ? colors.accentGold : "transparent" }]} />
            </Pressable>
          );
        })}
      </View>

      {activeTab === "jobs" ? <JobListTab /> : null}
      {activeTab === "discover" && !isEmployer ? <JobSwipeTab /> : null}
      {activeTab === "applications" ? <MyApplicationsTab /> : null}
      {activeTab === "postings" && isEmployer ? <MyPostingsTab /> : null}
      {!isEmployer ? <SavedSearchModal visible={savedSearchVisible} onClose={() => setSavedSearchVisible(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md },
  title: { fontSize: 32, lineHeight: 38, fontWeight: "800" },
  roundButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  segmentRow: { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.md, marginTop: spacing.sm, marginBottom: spacing.sm },
  segment: { alignItems: "center" },
  segmentText: { fontSize: 14, fontWeight: "500", paddingVertical: 6 },
  segmentActive: { fontWeight: "700" },
  segmentBar: { height: 2, alignSelf: "stretch", borderRadius: 1 },
});
