import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { CalendarClock, MapPin } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { radii, spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { useInboxStore } from "../../../store/useInboxStore";
import type { MessageItem } from "../../../services/inboxApi";
import { INTERVIEW_FORMAT_LABELS, buildSlotDate, formatInviteWhen } from "../utils/inboxFormat";
import { SlotPicker } from "./SlotPicker";

interface InterviewInviteCardProps {
  message: MessageItem;
  mine: boolean;
  inviterName: string;
}

// Figma O8 · "Görüşme daveti" kartı: tarih/saat, konum/format ve durum. Kabul et / Başka saat yalnızca davet edilen
// tarafta ve yalnızca bekleyen davette görünür; durum SUNUCU onayından sonra değişir.
export function InterviewInviteCard({ message, mine, inviterName }: InterviewInviteCardProps) {
  const { colors } = useTheme();
  const respond = useInboxStore((state) => state.respondToInvite);
  const invite = message.invite;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [slot, setSlot] = useState<{ dayOffset: number | null; time: string | null }>({ dayOffset: null, time: null });
  if (!invite) return null;

  async function run(input: { action: "accept" } | { action: "propose_alternative"; alternativeAt: string }) {
    setBusy(true);
    setError(null);
    try {
      await respond(message, input);
      setPicking(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "İşlem tamamlanamadı"));
    } finally {
      setBusy(false);
    }
  }

  function proposeAlternative() {
    if (slot.dayOffset === null || !slot.time) {
      setError("Gün ve saat seç");
      return;
    }
    const base = new Date();
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + slot.dayOffset + 1);
    void run({ action: "propose_alternative", alternativeAt: buildSlotDate(day, slot.time).toISOString() });
  }

  const canAnswer = !mine && invite.status === "pending";
  return (
    <View style={[styles.card, mine ? styles.own : styles.other, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="summary">
      <View style={styles.titleRow}>
        <CalendarClock size={16} color={colors.accentBlue} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Görüşme daveti</Text>
      </View>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>{mine ? "Davet gönderdin" : `${inviterName} görüşmeye davet etti`}</Text>
      <Text style={[styles.when, { color: colors.textPrimary }]}>{formatInviteWhen(invite.scheduledAt, invite.timeZone)}</Text>
      <View style={styles.metaRow}>
        <MapPin size={13} color={colors.textTertiary} />
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {INTERVIEW_FORMAT_LABELS[invite.format]}
          {invite.location ? ` · ${invite.location}` : ""}
        </Text>
      </View>

      {invite.status === "accepted" ? <Text style={[styles.status, { color: colors.success }]}>Kabul edildi</Text> : null}
      {invite.status === "reschedule_requested" ? (
        <Text style={[styles.status, { color: colors.textPrimary }]}>
          Başka saat istendi{invite.alternativeAt ? `: ${formatInviteWhen(invite.alternativeAt, invite.timeZone)}` : ""}
        </Text>
      ) : null}
      {invite.status === "pending" && mine ? <Text style={[styles.status, { color: colors.textSecondary }]}>Yanıt bekleniyor</Text> : null}

      {canAnswer && !picking ? (
        <View style={styles.actions}>
          <Pressable
            onPress={() => run({ action: "accept" })}
            disabled={busy}
            style={[styles.primary, { backgroundColor: colors.accentBlue, opacity: busy ? 0.6 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel="Daveti kabul et"
          >
            {busy ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.primaryText, { color: colors.textOnAccent }]}>Kabul et</Text>}
          </Pressable>
          <Pressable
            onPress={() => setPicking(true)}
            disabled={busy}
            style={[styles.secondary, { borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel="Başka saat öner"
          >
            <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>Başka saat</Text>
          </Pressable>
        </View>
      ) : null}

      {canAnswer && picking ? (
        <View style={styles.picker}>
          <SlotPicker dayOffset={slot.dayOffset} time={slot.time} onChange={(next) => setSlot({ dayOffset: next.dayOffset, time: next.time })} />
          <View style={styles.actions}>
            <Pressable onPress={proposeAlternative} disabled={busy} style={[styles.primary, { backgroundColor: colors.accentBlue, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
              {busy ? <ActivityIndicator color={colors.textOnAccent} /> : <Text style={[styles.primaryText, { color: colors.textOnAccent }]}>Saati öner</Text>}
            </Pressable>
            <Pressable onPress={() => setPicking(false)} disabled={busy} style={[styles.secondary, { borderColor: colors.border }]} accessibilityRole="button">
              <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>Vazgeç</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: "88%", borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, marginBottom: spacing.sm },
  own: { alignSelf: "flex-end" },
  other: { alignSelf: "flex-start" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 14, fontWeight: "800" },
  sub: { fontSize: 12, marginTop: 2 },
  when: { fontSize: 16, fontWeight: "800", marginTop: 8 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  meta: { fontSize: 12.5, flexShrink: 1 },
  status: { fontSize: 13, fontWeight: "700", marginTop: 10 },
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  primary: { flex: 1, height: 40, borderRadius: radii.pill, alignItems: "center", justifyContent: "center" },
  primaryText: { fontSize: 13.5, fontWeight: "800" },
  secondary: { flex: 1, height: 40, borderRadius: radii.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontSize: 13.5, fontWeight: "700" },
  picker: { marginTop: 12 },
  error: { fontSize: 12, marginTop: 8 },
});
