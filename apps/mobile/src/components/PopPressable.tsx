import type { ReactNode } from "react";
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { lightHaptic } from "../utils/haptics";

interface PopPressableProps extends Omit<PressableProps, "style" | "children"> {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

// Beğen / kaydet gibi butonlar: dokununca çok hafif titreşim + hafif "büyü-küçül" animasyonu.
export function PopPressable({ onPress, style, children, ...rest }: PopPressableProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  function handlePress(event: GestureResponderEvent) {
    lightHaptic();
    scale.value = withSequence(withTiming(1.22, { duration: 90 }), withTiming(1, { duration: 140 }));
    onPress?.(event);
  }

  return (
    <Pressable {...rest} onPress={handlePress}>
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}
