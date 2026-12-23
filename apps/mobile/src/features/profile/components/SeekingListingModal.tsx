import { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { JOB_WORK_TYPES, type JobWorkType } from "@dentsocia/shared-constants";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { SettingsScaffold } from "../../settings/components/SettingsScaffold";
import { updateCareer, type UserProfile } from "../../../services/profileApi";

interface SeekingListingModalProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile;
  onUpdated: (profile: UserProfile) => void;
}

// Figma H7 · İş arıyorum ilanı — "Klinikler seni bulsun". Şehirler, çalışma tipi, başlangıç tarihi,
// kısa not ve seçili vakaları gösterme. "Yayınla" iş arıyorum durumunu da açar.
export function SeekingListingModal({ visible, onClose, profile, onUpdated }: SeekingListingModalProps) {
  const { colors } = useTheme();
  const career = profile.career;
  const [cities, setCities] = useState<string[]>(career.seekCities);
  const [newCity, setNewCity] = useState("");
  const [workTypes, setWorkTypes] = useState<string[]>(career.seekWorkTypes);
  const [availableFrom, setAvailableFrom] = useState(career.availableFrom);
  const [note, setNote] = useState(career.seekNote);
  const [showCases, setShowCases] = useState(career.showCases);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addCity() {
    const city = newCity.trim();
    if (city && !cities.includes(city) && cities.length < 8) setCities([...cities, city]);
    setNewCity("");
  }

  function toggleType(type: JobWorkType) {
    setWorkTypes((current) => (current.includes(type) ? current.filter((item) => item !== type) : [...current, type]));
  }

  async function publish() {
    if (availableFrom && !/^\d{4}-\d{2}-\d{2}$/.test(availableFrom)) {
      setError("Tarihi YYYY-AA-GG biçiminde yaz (ör. 2026-12-01)");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      onUpdated(
        await updateCareer({
          openToWork: true,
          seekCities: cities,
          seekWorkTypes: workTypes,
          availableFrom,
          seekNote: note,
          showCases,
        }),
      );
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "İlan kaydedilemedi"));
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
    <SettingsScaffold visible={visible} title="İş arıyorum" onClose={onClose}>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>Klinikler seni bulsun</Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>Doğrulanmış klinikler bu ilanı görür. İstediğin an kapatırsın.</Text>

      <Text style={[styles.label, { color: colors.textSecondary }]}>ŞEHİRLER</Text>
      <View style={styles.chipRow}>{cities.map((city) => chip(city, true, () => setCities(cities.filter((item) => item !== city))))}</View>
      <View style={styles.cityRow}>
        <Input style={styles.cityInput} placeholder="+ Şehir ekle" value={newCity} onChangeText={setNewCity} onSubmitEditing={addCity} returnKeyType="done" />
      </View>

      <Text style={[styles.label, { color: colors.textSecondary }]}>ÇALIŞMA TİPİ</Text>
      <View style={styles.chipRow}>{JOB_WORK_TYPES.map((type) => chip(type, workTypes.includes(type), () => toggleType(type)))}</View>

      <Input label="Ne zaman başlayabilirsin?" placeholder="YYYY-AA-GG" value={availableFrom} onChangeText={setAvailableFrom} style={styles.field} autoCapitalize="none" />
      <Input label="Kısa not" value={note} onChangeText={setNote} multiline maxLength={300} style={styles.noteField} />

      <View style={[styles.switchCard, { backgroundColor: colors.surface }]}>
        <View style={styles.flex}>
          <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>Paylaşımlarımı göster</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>Vakaların klinik görünümünde yer alır</Text>
        </View>
        <Switch value={showCases} onValueChange={setShowCases} trackColor={{ true: colors.accentBlue }} />
      </View>

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <Button label="Yayınla" onPress={publish} loading={saving} fullWidth />
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 24, fontWeight: "800" },
  sub: { fontSize: 12, marginTop: 4, lineHeight: 17 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginTop: spacing.lg, marginBottom: spacing.sm },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, height: 34, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  cityRow: { marginTop: spacing.sm },
  cityInput: { minHeight: 44 },
  field: { marginTop: spacing.md },
  noteField: { marginTop: spacing.md, minHeight: 80, textAlignVertical: "top" },
  switchCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, padding: 14, marginVertical: spacing.md },
  flex: { flex: 1 },
  switchTitle: { fontSize: 14, fontWeight: "700" },
  error: { marginBottom: spacing.sm },
});
