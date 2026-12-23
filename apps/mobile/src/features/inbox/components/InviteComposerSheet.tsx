import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { radii, spacing } from "@dentsocia/ui-tokens";
import { ModalShell } from "../../../components/ModalShell";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { useTheme } from "../../../store/useThemeStore";
import { useInboxStore } from "../../../store/useInboxStore";
import type { InterviewFormat } from "../../../services/inboxApi";
import { INTERVIEW_FORMAT_LABELS, buildSlotDate, buildSlotDays, deviceTimeZone } from "../utils/inboxFormat";
import { SlotPicker } from "./SlotPicker";

interface InviteComposerSheetProps {
  visible: boolean;
  threadId: string;
  onClose: () => void;
}

// Kurum hesapları için: sohbetten yapılandırılmış "Görüşme daveti" gönderir.
export function InviteComposerSheet({ visible, threadId, onClose }: InviteComposerSheetProps) {
  const { colors } = useTheme();
  const sendInvite = useInboxStore((state) => state.sendInvite);
  const [slot, setSlot] = useState<{ dayOffset: number | null; time: string | null }>({ dayOffset: null, time: null });
  const [format, setFormat] = useState<InterviewFormat>("in_person");
  const [location, setLocation] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (slot.dayOffset === null || !slot.time) return setError("Gün ve saat seç");
    if (format === "in_person" && !location.trim()) return setError("Yüz yüze görüşme için konum yaz");
    const day = buildSlotDays()[slot.dayOffset]!.date;
    setSending(true);
    setError(null);
    try {
      await sendInvite(threadId, { scheduledAt: buildSlotDate(day, slot.time).toISOString(), timeZone: deviceTimeZone(), location: location.trim(), format });
      setSlot({ dayOffset: null, time: null });
      setLocation("");
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Davet gönderilemedi"));
    } finally {
      setSending(false);
    }
  }

  return (
    <ModalShell visible={visible} onClose={onClose} variant="sheet" contentStyle={styles.sheet}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Görüşme daveti gönder</Text>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <SlotPicker dayOffset={slot.dayOffset} time={slot.time} onChange={(next) => setSlot({ dayOffset: next.dayOffset, time: next.time })} />
        <Text style={[styles.label, { color: colors.textSecondary }]}>Format</Text>
        <View style={styles.formatRow}>
          {(Object.keys(INTERVIEW_FORMAT_LABELS) as InterviewFormat[]).map((key) => {
            const selected = format === key;
            return (
              <Pressable
                key={key}
                onPress={() => setFormat(key)}
                style={[styles.formatChip, { backgroundColor: selected ? colors.accentBlue : colors.surface, borderColor: selected ? colors.accentBlue : colors.border }]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.formatText, { color: selected ? colors.textOnAccent : colors.textPrimary }]}>{INTERVIEW_FORMAT_LABELS[key]}</Text>
              </Pressable>
            );
          })}
        </View>
        <Input
          label={format === "in_person" ? "Konum" : "Konum / bağlantı (isteğe bağlı)"}
          value={location}
          onChangeText={setLocation}
          maxLength={200}
          style={styles.field}
        />
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        <Button label="Daveti gönder" onPress={submit} loading={sending} fullWidth />
      </ScrollView>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  sheet: { maxHeight: "90%" },
  title: { fontSize: 17, fontWeight: "800", marginBottom: spacing.md },
  label: { fontSize: 12, fontWeight: "700", marginTop: spacing.md, marginBottom: spacing.xs },
  formatRow: { flexDirection: "row", gap: 8 },
  formatChip: { paddingHorizontal: 14, height: 36, borderRadius: radii.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  formatText: { fontSize: 13, fontWeight: "600" },
  field: { marginTop: spacing.md, marginBottom: spacing.md },
  error: { marginBottom: spacing.sm },
});
