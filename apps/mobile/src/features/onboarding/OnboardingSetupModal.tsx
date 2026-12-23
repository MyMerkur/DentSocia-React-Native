import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell } from "lucide-react-native";
import { create } from "zustand";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { JOB_WORK_TYPES, EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../store/useThemeStore";
import { useAuthStore } from "../../store/useAuthStore";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { createSavedSearch, getMySavedSearches } from "../../services/savedSearchApi";

const POPULAR_CITIES = ["İzmir", "Manisa", "İstanbul", "Antalya", "Aydın", "Ankara"];

// Oturum içi "Atla" bilgisi (cihazda kalıcı depolama kütüphanesi yok); kayıtlı arama varsa zaten hiç gösterilmez.
const useSetupDismissed = create<{ dismissed: boolean; dismiss: () => void }>((set) => ({
  dismissed: false,
  dismiss: () => set({ dismissed: true }),
}));

// Figma O4 · Kurulum soruları — "Nerede çalışmak istersin?" + çalışma tipi. Cevaplar kayıtlı aramaya
// dönüşür; uyan ilan çıkınca bildirim gelir ("Bunu senin için kaydedeceğiz").
export function OnboardingSetupModal() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const role = useAuthStore((state) => state.user?.role);
  const dismissed = useSetupDismissed((state) => state.dismissed);
  const dismiss = useSetupDismissed((state) => state.dismiss);
  const [needed, setNeeded] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [workTypes, setWorkTypes] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEmployer = role ? (EMPLOYER_ROLES as readonly string[]).includes(role) : true;

  useEffect(() => {
    if (!role || isEmployer || dismissed) return;
    getMySavedSearches()
      .then((items) => setNeeded(items.length === 0))
      .catch(() => setNeeded(false));
  }, [role, isEmployer, dismissed]);

  function toggle(list: string[], value: string, set: (next: string[]) => void) {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function addCustom() {
    const city = custom.trim();
    if (city && !cities.includes(city)) setCities([...cities, city]);
    setCustom("");
  }

  async function save() {
    if (cities.length === 0) {
      setError("En az bir şehir seç");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // Kayıtlı arama tek bir çalışma tipi taşır; birden fazla seçildiyse tipi boş bırakıp şehre göre kaydediyoruz.
      const workType = workTypes.length === 1 ? (workTypes[0] as (typeof JOB_WORK_TYPES)[number]) : undefined;
      for (const city of cities.slice(0, 3)) {
        await createSavedSearch({ label: city, criteria: { location: city, ...(workType ? { workType } : {}) } });
      }
      setNeeded(false);
      dismiss();
    } catch (err) {
      setError(getApiErrorMessage(err, "Kaydedilemedi"));
    } finally {
      setSaving(false);
    }
  }

  function chip(label: string, active: boolean, onPress: () => void) {
    return (
      <Pressable
        key={label}
        onPress={onPress}
        style={[styles.chip, { borderColor: active ? colors.accentBlue : colors.border, backgroundColor: active ? colors.iceBg : "transparent" }]}
        accessibilityRole="button"
      >
        <Text style={[styles.chipText, { color: active ? colors.accentBlue : colors.textPrimary }]}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <Modal visible={needed && !dismissed} animationType="slide" onRequestClose={dismiss}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.header}>
          <View />
          <Pressable onPress={dismiss} accessibilityRole="button">
            <Text style={[styles.skip, { color: colors.accentBlue }]}>Atla</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: colors.textPrimary }]}>Nerede çalışmak istersin?</Text>
          <Input placeholder="Şehir ara" value={custom} onChangeText={setCustom} onSubmitEditing={addCustom} returnKeyType="done" style={styles.search} />
          <View style={styles.chips}>
            {[...new Set([...cities, ...POPULAR_CITIES])].map((city) => chip(city, cities.includes(city), () => toggle(cities, city, setCities)))}
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Çalışma tipi</Text>
          <View style={styles.chips}>
            {JOB_WORK_TYPES.map((type) => chip(type, workTypes.includes(type), () => toggle(workTypes, type, setWorkTypes)))}
          </View>

          <View style={[styles.note, { backgroundColor: colors.surface }]}>
            <Bell size={18} color={colors.accentBlue} />
            <View style={styles.flex}>
              <Text style={[styles.noteTitle, { color: colors.textPrimary }]}>Bunu senin için kaydedeceğiz</Text>
              <Text style={[styles.noteSub, { color: colors.textSecondary }]}>Uyan yeni ilan çıkınca haber veririz.</Text>
            </View>
          </View>
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}>
          <Button label="Devam" onPress={save} loading={saving} fullWidth />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: spacing.md },
  skip: { fontSize: 14, fontWeight: "700" },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  title: { fontSize: 30, lineHeight: 36, fontWeight: "800", marginTop: spacing.md },
  search: { marginTop: spacing.md },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: spacing.sm },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, height: 34, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  label: { fontSize: 13, fontWeight: "700", marginTop: spacing.lg },
  note: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 14, marginTop: spacing.lg },
  flex: { flex: 1 },
  noteTitle: { fontSize: 14, fontWeight: "700" },
  noteSub: { fontSize: 12, marginTop: 2 },
  error: { marginTop: spacing.sm },
  footer: { paddingHorizontal: spacing.md },
});
