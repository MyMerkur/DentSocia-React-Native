import { useCallback, useRef } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useTabBarStore } from "../store/useTabBarStore";

const MIN_DELTA = 6; // titreme (küçük hareketler) çubuğu oynatmasın
const TOP_ZONE = 40; // en üste yakınken çubuk her zaman görünür

// Kaydırılan listenin onScroll'üne bağlanır: aşağı kaydırınca alt çubuk gizlenir, yukarı kaydırınca gelir.
// Ekran odağı bırakılınca çubuk geri gösterilir (diğer sekmelerde hep görünür).
export function useHideTabBarOnScroll() {
  const lastOffset = useRef(0);
  const setHidden = useTabBarStore((state) => state.setHidden);

  useFocusEffect(
    useCallback(() => {
      return () => setHidden(false);
    }, [setHidden]),
  );

  return useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const offset = contentOffset.y;
      // iOS esneme (bounce) bölgelerini yok say.
      if (offset < 0 || offset + layoutMeasurement.height > contentSize.height + 1) {
        lastOffset.current = Math.max(0, Math.min(offset, contentSize.height));
        return;
      }
      const delta = offset - lastOffset.current;
      if (offset <= TOP_ZONE) {
        setHidden(false);
      } else if (delta > MIN_DELTA) {
        setHidden(true);
      } else if (delta < -MIN_DELTA) {
        setHidden(false);
      }
      lastOffset.current = offset;
    },
    [setHidden],
  );
}
