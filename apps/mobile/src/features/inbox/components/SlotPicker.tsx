import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { radii, spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { SLOT_TIMES, buildSlotDays } from "../utils/inboxFormat";

interface SlotPickerProps {
  dayOffset: number | null;
  time: string | null;
  onChange: (next: { dayOffset: number; time: string | null } | { dayOffset: number | null; time: string }) => void;
}

// Görüşme için gün + saat seçici (yarından itibaren 14 gün, yarım saatlik dilimler).
export function SlotPicker({ dayOffset, time, onChange }: SlotPickerProps) {
  const { colors } = useTheme();
  const days = useMemo(() => buildSlotDays(), []);
  return (
    <View>
      <Text style={[styles.label, { color: colors.textSecondary }]}>Gün</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {days.map((day) => {
          const selected = dayOffset === day.offset;
          return (
            <Pressable
              key={day.offset}
              onPress={() => onChange({ dayOffset: day.offset, time })}
              style={[styles.chip, { backgroundColor: selected ? colors.accentBlue : colors.surface, borderColor: selected ? colors.accentBlue : colors.border }]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={day.label}
            >
              <Text style={[styles.chipText, { color: selected ? colors.textOnAccent : colors.textPrimary }]}>{day.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Text style={[styles.label, styles.labelSpaced, { color: colors.textSecondary }]}>Saat</Text>
      <View style={styles.grid}>
        {SLOT_TIMES.map((slot) => {
          const selected = time === slot;
          return (
            <Pressable
              key={slot}
              onPress={() => onChange({ dayOffset, time: slot } as { dayOffset: number | null; time: string })}
              style={[styles.timeChip, { backgroundColor: selected ? colors.accentBlue : colors.surface, borderColor: selected ? colors.accentBlue : colors.border }]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`Saat ${slot}`}
            >
              <Text style={[styles.chipText, { color: selected ? colors.textOnAccent : colors.textPrimary }]}>{slot}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "700", marginBottom: spacing.xs },
  labelSpaced: { marginTop: spacing.md },
  row: { gap: 8, paddingBottom: 2 },
  chip: { paddingHorizontal: 14, height: 36, borderRadius: radii.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  timeChip: { width: "22.5%", height: 36, borderRadius: radii.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
});
