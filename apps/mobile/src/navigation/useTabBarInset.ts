import { useSafeAreaInsets } from "react-native-safe-area-context";

// Alt sekme çubuğu içeriğin üstünde yüzer; kaydırılan ekranlar son öğenin çubuğun altında kalmaması için
// bu kadar alt boşluk bırakır (çubuk yüksekliği + güvenli alan).
export function useTabBarInset() {
  const insets = useSafeAreaInsets();
  return 76 + Math.max(insets.bottom, 8);
}
