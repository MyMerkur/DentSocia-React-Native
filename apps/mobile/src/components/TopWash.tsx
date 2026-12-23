import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "../store/useThemeStore";

interface TopWashProps {
  height?: number;
  // Figma: Bugün/Akış mavi-lavanta, ilan detayı sıcak mercan. Varsayılan marka vurgusu.
  color?: string;
  opacity?: number;
}

// Ekranın üstündeki yumuşak renk geçişi (Figma "Wash"). Dokunmaları geçirir, içeriğin arkasında durur.
export function TopWash({ height = 320, color, opacity = 0.22 }: TopWashProps) {
  const { colors } = useTheme();
  const tint = color ?? colors.accentGold;
  return (
    <View style={[styles.wash, { height }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={tint} stopOpacity={opacity} />
            <Stop offset="1" stopColor={tint} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#wash)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wash: { position: "absolute", top: 0, left: 0, right: 0 },
});
