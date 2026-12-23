import { useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Lock } from "lucide-react-native";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { TopWash } from "../../../components/TopWash";
import { KycModal } from "../../kyc/components/KycModal";

interface LockedFeedProps {
  onVerified: () => void;
}

// Figma O6 · Doğrulanmamış kullanıcının Akışı — sunucu vakaları KYC Level 1 altına zaten vermiyor (403);
// burada bulanık yer tutucu kareler ve "Belgeni yükle" çağrısı gösterilir.
export function LockedFeed({ onVerified }: LockedFeedProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [kycVisible, setKycVisible] = useState(false);
  const { width } = useWindowDimensions();
  const tileSize = Math.floor((width - spacing.md * 2 - 16) / 3);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
      <TopWash />
      <Text style={[styles.title, { color: colors.textPrimary }]}>Akış</Text>
      <View style={styles.grid}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <View key={index} style={[styles.tile, { width: tileSize, height: tileSize, backgroundColor: index % 3 === 2 ? colors.iceBg : colors.surface, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth }]} />
        ))}
      </View>
      <View style={styles.center}>
        <View style={[styles.lock, { backgroundColor: colors.surface }]}>
          <Lock size={22} color={colors.textPrimary} />
        </View>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Vakalar yalnızca doğrulanmış meslektaşlara açık</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Hasta görselleri kamuya kapalı. Diplomanı yükle, genelde 1 iş gününde açılır.
        </Text>
        <Pressable onPress={() => setKycVisible(true)} style={[styles.button, { backgroundColor: colors.accentBlue }]} accessibilityRole="button">
          <Text style={[styles.buttonText, { color: colors.textOnAccent }]}>Belgeni yükle</Text>
        </Pressable>
      </View>
      <KycModal
        visible={kycVisible}
        onClose={() => {
          setKycVisible(false);
          onVerified();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.md },
  title: { fontSize: 32, fontWeight: "800", marginBottom: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { borderRadius: 14 },
  center: { alignItems: "center", marginTop: spacing.xl, paddingHorizontal: spacing.md },
  lock: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  heading: { fontSize: 20, fontWeight: "800", textAlign: "center" },
  sub: { fontSize: 13, textAlign: "center", marginTop: spacing.sm, lineHeight: 19 },
  button: { height: 44, borderRadius: 22, paddingHorizontal: 28, alignItems: "center", justifyContent: "center", marginTop: spacing.lg },
  buttonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});
