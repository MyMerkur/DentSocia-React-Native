import type { ReactNode } from "react";
import { Modal, StyleSheet, View, type ModalProps } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { PageModeReset, usePageMode } from "./PageMode";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

interface SwipeBackModalProps extends Omit<ModalProps, "children"> {
  onClose: () => void;
  children: ReactNode;
}

const EDGE_WIDTH = 28; // iOS gibi: yalnızca sol kenardan başlayan kaydırma geri götürür
const CLOSE_DISTANCE = 110;
const CLOSE_VELOCITY = 700;
const SCREEN_OUT = 500;

// Tam ekran modal: geri butonuna ek olarak ekranın sol kenarından sağa kaydırınca kapanır (iOS "geri" hareketi).
// Kaydırma sırasında ekran parmağı takip eder; yeterince çekilmezse yerine döner.
export function SwipeBackModal({ onClose, children, ...modalProps }: SwipeBackModalProps) {
  const pageMode = usePageMode();
  const translateX = useSharedValue(0);

  const pan = Gesture.Pan()
    .hitSlop({ left: 0, width: EDGE_WIDTH })
    .activeOffsetX([-1000, 12])
    .failOffsetY([-18, 18])
    .onUpdate((event) => {
      translateX.value = Math.max(0, event.translationX);
    })
    .onEnd((event) => {
      if (event.translationX > CLOSE_DISTANCE || event.velocityX > CLOSE_VELOCITY) {
        translateX.value = withTiming(SCREEN_OUT, { duration: 160 }, (finished) => {
          if (finished) runOnJS(onClose)();
        });
      } else {
        translateX.value = withSpring(0);
      }
    });

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  if (pageMode) {
    return modalProps.visible ? (
      <PageModeReset>
        <View style={styles.root}>{children}</View>
      </PageModeReset>
    ) : null;
  }

  return (
    <Modal {...modalProps} onRequestClose={onClose} onShow={() => (translateX.value = 0)}>
      <GestureHandlerRootView style={styles.root}>
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.root, style]}>{children}</Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
