import { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, FlatList, Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { BlurView } from "@react-native-community/blur";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";

interface ImageViewerModalProps {
  visible: boolean;
  images: string[];
  startIndex?: number;
  onClose: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.6;

interface ZoomableImageProps {
  uri: string;
  dragY: SharedValue<number>;
  onZoomChange: (zoomed: boolean) => void;
  onRequestClose: () => void;
}

// Tek görsel: iki parmakla yakınlaştırma, yakınlaştırınca sürükleme, çift dokunuşla yakınlaştır/geri al,
// tek dokunuşla kapat, yakınlaşmamışken aşağı/yukarı sürükleyerek kapat.
function ZoomableImage({ uri, dragY, onZoomChange, onRequestClose }: ZoomableImageProps) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);
  const [zoomed, setZoomed] = useState(false);

  function setZoom(next: boolean) {
    setZoomed(next);
    onZoomChange(next);
  }

  // Yakınlaştırma, iki parmağın tam ortasına (odak noktası) göre yapılır: parmağın altındaki nokta yerinde kalır.
  const CENTER_X = SCREEN_WIDTH / 2;
  const CENTER_Y = SCREEN_HEIGHT / 2;
  const startFocalX = useSharedValue(0);
  const startFocalY = useSharedValue(0);

  const pinch = Gesture.Pinch()
    .onStart((event) => {
      startFocalX.value = event.focalX;
      startFocalY.value = event.focalY;
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    })
    .onUpdate((event) => {
      const next = Math.min(MAX_SCALE, Math.max(0.8, savedScale.value * event.scale));
      const ratio = next / savedScale.value;
      scale.value = next;
      // Odak noktası sabit kalsın + parmaklar kayarsa görsel de onlarla birlikte kaysın.
      tx.value = savedTx.value * ratio + (startFocalX.value - CENTER_X) * (1 - ratio) + (event.focalX - startFocalX.value);
      ty.value = savedTy.value * ratio + (startFocalY.value - CENTER_Y) * (1 - ratio) + (event.focalY - startFocalY.value);
    })
    .onEnd(() => {
      if (scale.value <= 1.02) {
        scale.value = withSpring(1);
        tx.value = withSpring(0);
        ty.value = withSpring(0);
        savedScale.value = 1;
        savedTx.value = 0;
        savedTy.value = 0;
        runOnJS(setZoom)(false);
      } else {
        // Kenarlardan taşmayı yumuşakça geri çek.
        const limitX = (SCREEN_WIDTH * (scale.value - 1)) / 2;
        const limitY = (SCREEN_HEIGHT * 0.8 * (scale.value - 1)) / 2;
        const clampedX = Math.max(-limitX, Math.min(limitX, tx.value));
        const clampedY = Math.max(-limitY, Math.min(limitY, ty.value));
        tx.value = withSpring(clampedX);
        ty.value = withSpring(clampedY);
        savedScale.value = scale.value;
        savedTx.value = clampedX;
        savedTy.value = clampedY;
        runOnJS(setZoom)(true);
      }
    });

  const panZoomed = Gesture.Pan()
    .enabled(zoomed)
    .minPointers(1)
    .onUpdate((event) => {
      const limitX = (SCREEN_WIDTH * (scale.value - 1)) / 2;
      const limitY = (SCREEN_HEIGHT * 0.8 * (scale.value - 1)) / 2;
      tx.value = Math.max(-limitX, Math.min(limitX, savedTx.value + event.translationX));
      ty.value = Math.max(-limitY, Math.min(limitY, savedTy.value + event.translationY));
    })
    .onEnd(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    });

  const dismissPan = Gesture.Pan()
    .enabled(!zoomed)
    .activeOffsetY([-14, 14])
    .failOffsetX([-14, 14])
    .onUpdate((event) => {
      dragY.value = event.translationY;
    })
    .onEnd((event) => {
      if (Math.abs(event.translationY) > 120 || Math.abs(event.velocityY) > 900) {
        runOnJS(onRequestClose)();
      } else {
        dragY.value = withSpring(0);
      }
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((event) => {
      if (scale.value > 1.02) {
        scale.value = withTiming(1);
        tx.value = withTiming(0);
        ty.value = withTiming(0);
        savedScale.value = 1;
        savedTx.value = 0;
        savedTy.value = 0;
        runOnJS(setZoom)(false);
      } else {
        // Çift dokunulan noktaya yakınlaş.
        const limitX = (SCREEN_WIDTH * (DOUBLE_TAP_SCALE - 1)) / 2;
        const limitY = (SCREEN_HEIGHT * 0.8 * (DOUBLE_TAP_SCALE - 1)) / 2;
        const targetX = Math.max(-limitX, Math.min(limitX, (CENTER_X - event.x) * (DOUBLE_TAP_SCALE - 1)));
        const targetY = Math.max(-limitY, Math.min(limitY, (CENTER_Y - event.y) * (DOUBLE_TAP_SCALE - 1)));
        scale.value = withTiming(DOUBLE_TAP_SCALE);
        tx.value = withTiming(targetX);
        ty.value = withTiming(targetY);
        savedScale.value = DOUBLE_TAP_SCALE;
        savedTx.value = targetX;
        savedTy.value = targetY;
        runOnJS(setZoom)(true);
      }
    });

  const singleTap = Gesture.Tap().onEnd(() => {
    runOnJS(onRequestClose)();
  });

  const gesture = Gesture.Simultaneous(pinch, panZoomed, dismissPan, Gesture.Exclusive(doubleTap, singleTap));

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value + (scale.value <= 1.02 ? dragY.value : 0) },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.page}>
        <Animated.View style={style}>
          <Image source={{ uri }} style={styles.image} resizeMode="contain" />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

// Tam ekran görsel görüntüleyici: şeffaf (bulanık, koyu) arka plan, hafif açılış animasyonu, iki parmakla zoom.
export function ImageViewerModal({ visible, images, startIndex = 0, onClose }: ImageViewerModalProps) {
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(0);
  const dragY = useSharedValue(0);
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const listRef = useRef<FlatList<string>>(null);

  useEffect(() => {
    if (visible) {
      dragY.value = 0;
      progress.value = 0;
      progress.value = withTiming(1, { duration: 240 });
      setIndex(startIndex);
      setZoomed(false);
    }
  }, [visible, startIndex, progress, dragY]);

  const finishClose = useCallback(() => onClose(), [onClose]);
  const requestClose = useCallback(() => {
    progress.value = withTiming(0, { duration: 170 }, (finished) => {
      if (finished) runOnJS(finishClose)();
    });
  }, [progress, finishClose]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * Math.max(0.25, 1 - Math.abs(dragY.value) / 400),
  }));
  const contentStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.9 + progress.value * 0.1 }],
  }));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={requestClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <BlurView style={StyleSheet.absoluteFill} blurType="dark" blurAmount={14} overlayColor="rgba(0,0,0,0.55)" reducedTransparencyFallbackColor="rgba(0,0,0,0.9)" />
        </Animated.View>
        <Animated.View style={[styles.root, contentStyle]}>
          <FlatList
            ref={listRef}
            data={images}
            keyExtractor={(uri, i) => `${i}-${uri}`}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed && images.length > 1}
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={Math.min(startIndex, Math.max(0, images.length - 1))}
            getItemLayout={(_, i) => ({ length: SCREEN_WIDTH, offset: SCREEN_WIDTH * i, index: i })}
            onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH))}
            renderItem={({ item: uri }) => <ZoomableImage uri={uri} dragY={dragY} onZoomChange={setZoomed} onRequestClose={requestClose} />}
          />
          <Pressable onPress={requestClose} style={[styles.close, { top: insets.top + 10 }]} accessibilityRole="button" accessibilityLabel="Kapat" hitSlop={8}>
            <X size={20} color="#FFFFFF" />
          </Pressable>
          {images.length > 1 ? (
            <Text style={[styles.counter, { bottom: insets.bottom + 16 }]}>
              {index + 1} / {images.length}
            </Text>
          ) : null}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  page: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, alignItems: "center", justifyContent: "center" },
  image: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.8 },
  close: { position: "absolute", right: 16, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.18)" },
  counter: { position: "absolute", alignSelf: "center", color: "#FFFFFF", fontSize: 12, fontWeight: "600", backgroundColor: "rgba(0,0,0,0.45)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: "hidden" },
});
