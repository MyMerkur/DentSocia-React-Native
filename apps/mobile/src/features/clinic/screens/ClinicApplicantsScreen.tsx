import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BadgeCheck, Users } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Avatar } from "../../../components/Avatar";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";
import { getClinicApplicants, getClinicSeekers, type ClinicApplicant, type ClinicSeeker } from "../../../services/clinicApi";
import { updateApplicationStatus, type ApplicationStatus } from "../../../services/jobApi";
import { UserProfileModal } from "../../profiles/components/UserProfileModal";
import { relativeTime } from "../../cases/relativeTime";

type Filter = "all" | ApplicationStatus;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Tümü" },
  { key: "pending", label: "Bekleyen" },
  { key: "accepted", label: "Kabul" },
  { key: "rejected", label: "Red" },
];

// Figma K6 · Başvuranlar (Adaylar sekmesi). "İş arayan" (aday keşfi) Figma'da ayrı bir çip;
// bu uygulamada aday keşfi Eşleşmelerim / Sniper üzerinden yürüyor, buraya taşınmadı.
export function ClinicApplicantsScreen() {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"applicants" | "seekers">("applicants");
  const [seekers, setSeekers] = useState<ClinicSeeker[]>([]);
  const [seekerProfileId, setSeekerProfileId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [items, setItems] = useState<ClinicApplicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [profileTarget, setProfileTarget] = useState<ClinicApplicant | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await getClinicApplicants(filter === "all" ? undefined : filter));
    } catch (err) {
      setError(getApiErrorMessage(err, "Başvuranlar yüklenemedi"));
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    if (mode !== "seekers") return;
    setLoading(true);
    setError(null);
    getClinicSeekers()
      .then(setSeekers)
      .catch((err) => setError(getApiErrorMessage(err, "Adaylar yüklenemedi")))
      .finally(() => setLoading(false));
  }, [mode]);

  async function decide(item: ClinicApplicant, status: "accepted" | "rejected") {
    setActingId(item.id);
    try {
      await updateApplicationStatus(item.id, status);
      setItems((current) =>
        filter === "all" ? current.map((entry) => (entry.id === item.id ? { ...entry, status } : entry)) : current.filter((entry) => entry.id !== item.id),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "İşlem yapılamadı"));
    } finally {
      setActingId(null);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Adaylar</Text>
      <View style={styles.chips}>
        {(["applicants", "seekers"] as const).map((key) => {
          const active = mode === key;
          return (
            <Pressable key={key} onPress={() => setMode(key)} style={[styles.chip, { backgroundColor: active ? colors.textPrimary : colors.surface }]} accessibilityRole="button">
              <Text style={[styles.chipText, { color: active ? colors.background : colors.textPrimary }]}>{key === "applicants" ? "Başvuranlar" : "İş arayan"}</Text>
            </Pressable>
          );
        })}
      </View>
      {mode === "seekers" ? (
        <FlatList
          data={seekers}
          keyExtractor={(item) => item.applicant.id}
          contentContainerStyle={[styles.list, { paddingBottom: tabInset }]}
          ListEmptyComponent={
            loading ? <Skeleton height={120} radius={16} /> : error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : <EmptyState icon={Users} title="Şu an iş arayan aday yok" description="İş arıyorum ilanı yayınlayan hekimler burada görünür." />
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => setSeekerProfileId(item.applicant.id)} style={[styles.card, { backgroundColor: colors.surface }]} accessibilityRole="button">
              <View style={styles.head}>
                <Avatar name={item.applicant.displayName} imageUrl={item.applicant.avatarUrl} size="sm" />
                <View style={styles.flex}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>{item.applicant.displayName}</Text>
                    {item.kycVerified ? <BadgeCheck size={14} color={colors.accentBlue} /> : null}
                  </View>
                  <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
                    {[item.experienceYears != null ? `${item.experienceYears} yıl` : null, item.city].filter(Boolean).join(" · ")}
                  </Text>
                </View>
              </View>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {[item.seekCities.join(", "), item.seekWorkTypes.join(", "), item.availableFrom ? `Başlayabilir: ${item.availableFrom}` : ""].filter(Boolean).join(" · ")}
              </Text>
              {item.seekNote ? <Text style={[styles.message, { color: colors.textPrimary }]} numberOfLines={3}>{item.seekNote}</Text> : null}
            </Pressable>
          )}
        />
      ) : null}
      {mode === "applicants" ? (
      <View style={styles.chips}>
        {FILTERS.map((item) => {
          const active = item.key === filter;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.chip, { backgroundColor: active ? colors.textPrimary : colors.surface }]}
              accessibilityRole="button"
            >
              <Text style={[styles.chipText, { color: active ? colors.background : colors.textPrimary }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
      ) : null}

      {mode === "applicants" && loading ? (
        <View style={styles.pad}><Skeleton height={140} radius={16} /></View>
      ) : mode === "applicants" ? (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: tabInset }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            error ? (
              <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
            ) : (
              <EmptyState icon={Users} title="Bu filtrede başvuru yok" description="Yeni başvurular burada listelenir." />
            )
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <Pressable onPress={() => setProfileTarget(item)} style={styles.head} accessibilityRole="button">
                <Avatar name={item.applicant.displayName} imageUrl={item.applicant.avatarUrl} size="sm" />
                <View style={styles.flex}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>{item.applicant.displayName}</Text>
                    {item.kycVerified ? <BadgeCheck size={14} color={colors.accentBlue} /> : null}
                  </View>
                  <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
                    {[item.experienceYears != null ? `${item.experienceYears} yıl` : null, item.city, item.desiredPositions[0] ? `#${item.desiredPositions[0]}` : null].filter(Boolean).join(" · ") || "Profil bilgisi yok"}
                  </Text>
                </View>
              </Pressable>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>{item.jobTitle} · {relativeTime(item.createdAt)}</Text>
              {item.message ? <Text style={[styles.message, { color: colors.textPrimary }]} numberOfLines={3}>{item.message}</Text> : null}
              {item.status === "pending" ? (
                <View style={styles.actions}>
                  <Pressable disabled={actingId === item.id} onPress={() => decide(item, "accepted")} style={[styles.accept, { backgroundColor: colors.accentBlue }]} accessibilityRole="button">
                    <Text style={[styles.acceptText, { color: colors.textOnAccent }]}>Kabul et</Text>
                  </Pressable>
                  <Pressable disabled={actingId === item.id} onPress={() => decide(item, "rejected")} style={[styles.reject, { borderColor: colors.border }]} accessibilityRole="button">
                    <Text style={[styles.rejectText, { color: colors.textPrimary }]}>Reddet</Text>
                  </Pressable>
                </View>
              ) : (
                <Text style={[styles.meta, { color: item.status === "accepted" ? colors.success : colors.textSecondary }]}>
                  {item.status === "accepted" ? "Kabul edildi" : "Reddedildi"}
                </Text>
              )}
            </View>
          )}
        />
      ) : null}
      <UserProfileModal visible={seekerProfileId !== null} userId={seekerProfileId} onClose={() => setSeekerProfileId(null)} />
      <UserProfileModal
        visible={profileTarget !== null}
        userId={profileTarget?.applicant.id ?? null}
        onClose={() => setProfileTarget(null)}
        application={profileTarget ? { id: profileTarget.id, message: profileTarget.message, createdAt: profileTarget.createdAt, status: profileTarget.status } : null}
        onDecided={(id, status) =>
          setItems((current) => (filter === "all" ? current.map((entry) => (entry.id === id ? { ...entry, status } : entry)) : current.filter((entry) => entry.id !== id)))
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 32, fontWeight: "800", paddingHorizontal: spacing.md },
  chips: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  pad: { paddingHorizontal: spacing.md },
  list: { paddingHorizontal: spacing.md, paddingBottom: 120 },
  error: { textAlign: "center", marginTop: spacing.lg },
  card: { borderRadius: 16, padding: 14, marginBottom: spacing.sm, gap: 6 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  flex: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  meta: { fontSize: 12 },
  message: { fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: "row", gap: 8, marginTop: 4 },
  accept: { flex: 1, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  acceptText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  reject: { flex: 1, height: 38, borderRadius: 19, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  rejectText: { fontSize: 13, fontWeight: "700" },
});
