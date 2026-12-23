import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Plus } from "lucide-react-native";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { MyPostingsTab } from "../../jobs/components/MyPostingsTab";

// Figma K2 · İlanlarım — başlık + "+" ile ilan oluştur (K3–K4 sihirbazı CreateJobModal'dır).
export function ClinicJobsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [createSignal, setCreateSignal] = useState(0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>İlanlarım</Text>
        <Pressable onPress={() => setCreateSignal((value) => value + 1)} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Yeni ilan">
          <Plus size={18} color={colors.textPrimary} />
        </Pressable>
      </View>
      <MyPostingsTab createSignal={createSignal} hideCreateButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  title: { fontSize: 32, fontWeight: "800" },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
