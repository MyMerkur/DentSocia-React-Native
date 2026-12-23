import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";

interface SettingsScaffoldProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

// Figma O10–O13 ortak iskelet: tam ekran modal, ortada başlık, solda yuvarlak geri butonu.
export function SettingsScaffold({ visible, title, onClose, children }: SettingsScaffoldProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Geri">
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <View style={styles.round} />
        </View>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>{children}</ScrollView>
      </View>
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  content: { paddingHorizontal: spacing.md },
});
