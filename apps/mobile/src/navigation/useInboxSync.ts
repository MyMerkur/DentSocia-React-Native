import { useEffect } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { startInboxSync, stopInboxSync } from "../store/useInboxStore";

// Giriş yapılmışken mesaj senkronunu açık tutar (liste kapalıyken de rozet/önizleme güncellenir).
// Token yenilenince soket değişir → dinleyiciler yeniden bağlanır. Çıkışta durum sıfırlanır.
export function useInboxSync() {
  const accessToken = useAuthStore((state) => state.accessToken);
  useEffect(() => {
    if (!accessToken) return;
    return startInboxSync();
  }, [accessToken]);
  useEffect(() => () => stopInboxSync(), []);
}
