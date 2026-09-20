# NEXORA — Tasarım Sistemi v2 (Claude Code Uygulama Dosyası)

**Durum:** Onaylandı — bu doküman `packages/ui-tokens` ve mobil paylaşılan bileşen kütüphanesindeki **Faz 5 v1 çalışmasının yerine geçer.** Önceki tasarım "sert" ve ardından "kahverengi" bulunduğu için reddedildi; bu sürüm o geri bildirimlerden sonra 4 iterasyonda (v1 → v2 → palet karşılaştırması → etkileşimli prototip) onaylanan **"Gece Laciverti & Altın"** kimliğini tanımlar.

**Referans görsel dosyalar** (bu konuşmada teslim edildi, Claude Code'un çalışma dizinine kopyalanabilir/ekran görüntüsü olarak incelenebilir):
- `nexora-design-final.html` — 6 ekranın hem karanlık hem aydınlık moddaki son hali (bu dosyanın esas kaynağı)
- `nexora-interaction-system.html` — canlı/tıklanabilir prototip; kalp animasyonu, bottom sheet, iskelet yükleme, kilitli kart parıltısı, yenile ikonu burada çalışır halde görülebilir
- `nexora-palette-compare.html` — elenen alternatif paletler (referans amaçlı, kod olarak kullanılmayacak)

---

## 1. Renk Sistemi

Kimlik: **soğuk lacivert zemin + sıcak altın vurgu.** Kahverengi/amber/toprak tonu **yok** — bu, bir önceki iterasyonda kullanıcı tarafından açıkça reddedildi, tekrar edilmemeli. Aydınlık mod koyu modun basit tersi değil; aynı "jewel" (soğuk, doygun) aile içinde ayrıca tasarlandı.

### 1.1 Token tablosu

| Token | Karanlık | Aydınlık | Kullanım |
|---|---|---|---|
| `bg` / `page` | `#0D1220` | `#F5F6FA` | Ekran zemini |
| `surface1` (s1) | `#131A2C` | `#FFFFFF` | Kart, input kutusu, en üst yüzey katmanı |
| `surface2` (s2) | `#1A2238` | `#ECEFF7` | İkincil yüzey (etiket zemini, seçili olmayan sekme vb.) |
| `surface3` (s3) | `#212B45` | `#E1E5F1` | Üçüncül yüzey (nested/vurgulu alan) |
| `hair` | `rgba(160,180,255,.09)` | `rgba(20,30,60,.08)` | İnce ayraç çizgisi |
| `hairStrong` | `rgba(160,180,255,.17)` | `rgba(20,30,60,.14)` | Kart kenarlığı, input kenarlığı |
| `gold` | `#D8B872` | `#9C7635` | Birincil marka vurgusu, CTA |
| `goldStrong` | `#E8CB92` | `#B8863E` | Gradient'in açık ucu, hover/basılı durum |
| `goldBg` | `rgba(216,184,114,.13)` | `rgba(156,118,53,.10)` | Rozet/kilit zemin rengi |
| `ice` | `#7FA8FF` | `#3E63D6` | İkincil/bilgi rengi (mavi tik, iş ilanı etiketi) |
| `iceBg` | `rgba(127,168,255,.14)` | `rgba(62,99,214,.10)` | İkincil rozet zemini |
| `text` | `#EDEFF5` | `#161B2E` | Birincil metin |
| `textDim` | `#9AA3BD` | `#4C5670` | İkincil metin |
| `textFaint` | `#5C6580` | `#8790A8` | Üçüncül/etiket metni |
| `success` | `#6FCB9E` | `#2F9E68` | Onay, doğrulama, olumlu durum |
| `danger` | `#E27A72` | `#C1433A` | **Yalnızca gerçek acil/hata durumları** — kalp/beğeni gibi UI element renklerinde kullanılabilir ama genel "dikkat" rengi olarak abartılmamalı |
| `photoA` / `photoB` | `#283350` / `#111726` | `#DCE1F0` / `#C7CEE8` | Fotoğraf/avatar placeholder gradient'i |

> **Sağlık/tıp UX kuralı:** Kırmızı yalnızca gerçek acil/hata bildirimi için ayrılmalı (örn. KYC reddi, ödeme hatası); genel "önemli" vurgusu için **altın** kullanılmalı. Bu, hekim kullanıcı kitlesinde kırmızının taşıdığı klinik "alarm" çağrışımını korumak içindir.

### 1.2 Erişilebilirlik
- Metin/zemin kontrastı en az **WCAG 2.1 AA (4.5:1)** olmalı — yukarıdaki `text`/`textDim` çiftleri her iki modda da bu eşiği geçecek şekilde seçildi. Yeni bir renk eklenirken bu oran kontrol edilmeli.
- Yalnızca renkle anlam taşınmamalı (örn. kilitli içerik hem renk hem kilit ikonuyla işaretleniyor).

### 1.3 Uygulama — `packages/ui-tokens`

```ts
// packages/ui-tokens/src/colors.ts
export const darkColors = {
  bg: '#0D1220', page: '#0D1220',
  surface1: '#131A2C', surface2: '#1A2238', surface3: '#212B45',
  hairline: 'rgba(160,180,255,0.09)', hairlineStrong: 'rgba(160,180,255,0.17)',
  gold: '#D8B872', goldStrong: '#E8CB92', goldBg: 'rgba(216,184,114,0.13)',
  ice: '#7FA8FF', iceBg: 'rgba(127,168,255,0.14)',
  text: '#EDEFF5', textDim: '#9AA3BD', textFaint: '#5C6580',
  success: '#6FCB9E', danger: '#E27A72',
  photoA: '#283350', photoB: '#111726',
} as const;

export const lightColors = {
  bg: '#F5F6FA', page: '#F5F6FA',
  surface1: '#FFFFFF', surface2: '#ECEFF7', surface3: '#E1E5F1',
  hairline: 'rgba(20,30,60,0.08)', hairlineStrong: 'rgba(20,30,60,0.14)',
  gold: '#9C7635', goldStrong: '#B8863E', goldBg: 'rgba(156,118,53,0.10)',
  ice: '#3E63D6', iceBg: 'rgba(62,99,214,0.10)',
  text: '#161B2E', textDim: '#4C5670', textFaint: '#8790A8',
  success: '#2F9E68', danger: '#C1433A',
  photoA: '#DCE1F0', photoB: '#C7CEE8',
} as const;

export type ColorTokens = typeof darkColors;
```

---

## 2. Tipografi

Üç font ailesi, kesin kullanım kuralları:

| Font | Rol | Nerede |
|---|---|---|
| **Fraunces** (serif, değişken ağırlık) | Marka/başlık | Logo tipi, ekran başlıkları (h1/h2), kullanıcı adı, fiyat rakamı, "Toplam" tutar. **Duygusal ağırlık** taşıyan her yer. |
| **Manrope** (sans) | Gövde/UI | Buton metni, gövde metni, form etiketleri, kart açıklamaları — **varsayılan font**. |
| **IBM Plex Mono** | Yapısal/teknik etiket | **Sadece küçük, yapısal veri**: eyebrow/kategori etiketi, zaman damgası, hashtag/etiket rozetleri, durum çubuğu saati. |

> **Önemli düzeltme (v1→v2 geri bildiriminden):** Plex Mono kullanımı v1'de aşırıydı ve tasarımı "soğuk/teknik" gösterdi ("sert" geri bildirimi). Bu sürümde mono kullanımı kasıtlı olarak azaltıldı — form etiketleri (E-posta, Şifre vb.) artık **Manrope** kullanıyor, mono sadece gerçekten yapısal/meta veri için kalıyor. Bu oranı genişletmeyin.

### Ölçek

| Stil | Font | Boyut | Ağırlık | Kullanım |
|---|---|---|---|---|
| Display | Fraunces | 28–32 | 500 | Onboarding wordmark, plan fiyatı |
| H1 | Fraunces | 19–20 | 500 | Ekran başlığı ("Akış", "Kimlik Doğrulama") |
| H2 | Fraunces | 17–18 | 500 | Kart içi isim (hoca adı, kullanıcı adı) |
| Body | Manrope | 13–14 | 400/500 | Gövde metni |
| Body Small | Manrope | 11–12 | 500/600 | İkincil bilgi, kart alt metni |
| Label | Manrope | 9.5–10 | 700, uppercase, +6% tracking | Form alan etiketi |
| Mono Meta | IBM Plex Mono | 8.5–11 | 400/500, uppercase | Eyebrow, hashtag, zaman damgası |
| Button | Manrope | 12.5–13 | 800 | Tüm buton metinleri |

React Native'de `expo-font` yerine (bare RN) statik font dosyaları `assets/fonts` altına eklenip `react-native.config.js` ile link edilmeli; varyable font desteklenmiyorsa Fraunces için en az **400/500/600** statik kesitleri paket olarak eklenmeli.

---

## 3. Radius Hiyerarşisi

Kasıtlı olarak **tek tip değil** — her eleman tipi kendi radius kademesinde. Bu, "jenerik AI UI kit" görünümünden kaçınmanın ana tekniklerinden biri; değiştirilmemeli.

| Token | Değer | Kullanım |
|---|---|---|
| `radius.pill` | `999px` | Birincil CTA butonları, rozet/pill etiketler |
| `radius.card` | `16px` | Kart, job-card, sonuç kartı |
| `radius.sheet` | `20px` | Bottom sheet üst köşeleri, plan kartı (18px de kabul edilebilir) |
| `radius.field` | `10px` | Input kutusu, küçük etiket/tag, grid görsel kare |
| `radius.icon` | `6px` | Küçük ikon zemini, checkbox benzeri kontrol |

---

## 4. Yüzey / Derinlik Sistemi (Elevation)

**Ağır `box-shadow` kullanılmıyor.** Derinlik, katmanlı ton (tonal surface) ile veriliyor: her üst katman bir önceki katmandan biraz daha açık (koyu modda) / biraz daha belirgin (aydınlık modda) bir yüzey rengi alıyor (`surface1 → surface2 → surface3`). Bu, 2026 dark-mode trendiyle uyumlu ve düz gölgelerden daha "premium" okunuyor.

İstisnalar (gölge kullanılabilir yerler):
- Telefon çerçevesi / kart en dış konteyner — çok hafif, geniş yayılımlı gölge (`0 18px 40px -20px rgba(0,0,0,.6)` koyu / `0 18px 36px -20px rgba(30,40,80,.16)` açık)
- CTA butonunun altında marka rengiyle uyumlu "glow" (`0 10px 22px -8px var(--goldBg)`)

**Glassmorphism (`backdrop-filter: blur`) yalnızca cerrahi olarak** kullanılıyor: bottom sheet arkaplanı, alt tab bar zemini, bildirim toast'ı. Kart/sayfa gibi statik yüzeylerde **kullanılmıyor** — her yerde blur, tasarımı ucuzlatıyor.

React Native karşılığı: `expo-blur` yok (bare RN) → `@react-native-community/blur` paketi ile `BlurView`, sadece yukarıdaki 3 kullanım noktasında.

---

## 5. Boşluk (Spacing) Ölçeği

4pt taban birim önerilir:

`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`

Kart iç boşluğu: 12–16px · Ekran kenar boşluğu: 16–20px · Bileşenler arası dikey boşluk: 8–13px (mockuplardaki değerler bu ölçeğin en yakın katına yuvarlanabilir).

---

## 6. Hareket / Animasyon Spesifikasyonu

Tüm easing/süre değerleri `nexora-interaction-system.html`'den birebir alındı; RN karşılıkları `react-native-reanimated` ile verilmiştir.

### 6.1 Easing sabitleri

```ts
// packages/ui-tokens/src/motion.ts
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);     // CSS: cubic-bezier(.16,1,.3,1)
export const spring = { damping: 12, stiffness: 180, mass: 0.9 }; 
// CSS karşılığı cubic-bezier(.34,1.56,.64,1) — hafif "bounce/overshoot" hissi
```

### 6.2 Etkileşim envanteri

| Etkileşim | Süre / Easing | Davranış | Reanimated karşılığı |
|---|---|---|---|
| **İskelet yükleme** (shimmer) | 1.3s, `linear`, `infinite` | İçerik gelene kadar kart üzerinde soldan sağa parlayan gradient bandı — **spinner değil** | `withRepeat(withTiming(...,{duration:1300,easing:Easing.linear}), -1)` ile `translateX` üzerinde hareket eden gradient overlay |
| **Kalp/beğeni** | 0.38s, spring | Tıklanınca ikon `scale(1)→1.35→1` sıçraması + renk kırmızıya döner, sayaç +1 | `withSequence(withSpring(1.35,{damping:6,stiffness:300}), withSpring(1))` |
| **Kilitli kart parıltısı** | 1.1s, `ease-out`, **tek seferlik** (loop değil), 0.3s gecikmeli | Kart ilk göründüğünde altın bir ışık huzmesi bir kez soldan sağa geçer, dikkat çeker sonra durur | `withDelay(300, withTiming(...,{duration:1100}))` — tekrar tetiklemek için component key değiştirilebilir, `withRepeat` **kullanılmamalı** |
| **Bottom sheet açılış** | 0.38s, spring | `translateY(100%) → 0`, arka planda `backdrop-filter: blur(3px)` fade-in | `withSpring(0, {damping:16, stiffness:200})` on `translateY`; arka plan `BlurView` opacity `withTiming` |
| **Özel yenile ikonu** | 0.7s, `ease-out` | Jenerik spinner **değil** — markanın kendi logo işareti 720° dönüyor (tam 2 tur, "aşırı istekli" hissi için) | `withTiming(rotate + 720, {duration:700, easing: easeOut})` |
| **Sekme geçişi / dot işaretleyici** | 0.2s, `ease-out` | Aktif sekme altında nokta belirir, ikon rengi değişir | `withTiming` opacity + translateY |
| **Kart hover/basılı (mobilde: press)** | 0.15s, `ease-out` | Hafif `scale(0.98)` basılma hissi | `Pressable` + `withTiming(0.98, {duration:150})` |
| **İçerik fade-up** (yeni veri geldiğinde) | 0.5s, `ease-out` | `opacity 0→1` + `translateY(10px)→0` | `withTiming` |

**Genel kural:** Hiçbir yerde jenerik/varsayılan "loading spinner" veya "ActivityIndicator" kullanılmıyor. Yükleme her zaman ya iskelet shimmer (içerik listeleri) ya da markalı döner ikon (manuel yenileme/buton içi) ile gösteriliyor.

---

## 7. Bileşen Envanteri

Aşağıdaki bileşenler `packages/ui-tokens` üzerine kurulu paylaşılan bir `@nexora/ui` (veya mevcut mobil bileşen kütüphanesi neredeyse orada) paketinde yeniden inşa edilmeli. Her biri için mockup'taki karşılık gelen CSS sınıfı referans olarak verildi.

1. **Button — Primary** (`.btn-solid`) — pill radius, `gold→goldStrong` gradient zemin, koyu metin (`#171208` sabit, temadan bağımsız — altın zemin üzerinde her zaman koyu metin okunurluğu için), altında marka renginde glow gölgesi.
2. **Button — Ghost/Secondary** — mockup'ta örtük (link-soft tarzı metin buton); kenarlıksız, `textDim` renginde, `gold` renginde vurgulu kelime.
3. **Card** (`.card`) — `surface1` zemin, `hairline` kenarlık, `16px` radius, üstte opsiyonel foto alanı (`photoA→photoB` gradient), altta içerik paddingi.
4. **Locked/Paywall Card** (`.locked-top` + `.locked-bottom`) — üstte kısmi içerik önizlemesi, alttan yukarı `transparent→goldBg` gradient + kilit ikonu + "Devamı için abone ol" — ilk render'da tek seferlik parıltı animasyonu tetiklenir.
5. **Job/Announcement Card** (`.job-card`) — `ice` renginde kategori rozeti, klinik adı Fraunces, CTA ok işaretiyle.
6. **Tag/Badge** — iki varyant: mono meta etiket (`.tag`, surface2 zemin) ve pill rozet (`.pill`, "Mavi Tik" gibi statü rozetleri).
7. **Input Field** (`.field .box`) — `surface1` zemin, `hairlineStrong` kenarlık, `10px` radius, üstte uppercase mono/Manrope etiket.
8. **Bottom Sheet** — spring fizikli, backdrop blur, abonelik/ödeme akışları için ana konteyner.
9. **Tab Bar + Elevated Create Button** (`.mini-tabbar` / `.mini-tab-create`) — yarı saydam + blur zemin, ortada standart sekmelerden **fiziksel olarak yukarı taşan, dairesel, gradient dolgulu** "paylaş/oluşturma" butonu — bu görsel farklılaştırma korunmalı, düz bir 5. sekme haline getirilmemeli.
10. **Skeleton Loader** — kart şablonlarının shimmer versiyonu, gerçek içerik gelene kadar gösterilir.
11. **Heart/Like Button** — inline SVG kalp ikonu + spring pop animasyonu + canlı sayaç.
12. **Avatar** (küçük: `.avatar` 28px dairesel / büyük: `.avatar-lg` 62px, `page` rengiyle 3px kenarlık ile "kesilmiş" görünüm) — büyük avatar profil kapak fotoğrafının üzerine mutlak konumlandırılır (`.cover-wrap{overflow:visible}` + `position:absolute` — bu, v1'de kırpılma hatasına yol açan yapı düzeltilmiş haliyle).
13. **Progress/Steps Indicator** (KYC akışı) — numaralı adım + aktif adım altın renkte + ince ilerleme çizgisi.
14. **Result/Confirmation Card** — başarı durumunda `success` renginde kenarlık + hafif zemin tonu + tik ikonu.

---

## 8. İkon Stratejisi

Mockuplarda ikonlar bilinçli olarak **özel çizilmiş minimal geometrik şekiller** (CSS border/pseudo-element ile) kullanılıyor — jenerik bir ikon setinin (Feather/Ionicons vb. varsayılan hali) doğrudan kopyalanması **istenmiyor**, çünkü bu "AI/şablon" hissini güçlendiren ana etkenlerden biri. Üretimde:

- **Çizgi kalınlığı tutarlı** olmalı (mockup'ta ~1.3–1.6px eşdeğeri, RN'de `strokeWidth` ile).
- Kilit, doküman, kart ikonları gibi tekrar eden özel ikonlar için **tek bir özel SVG ikon seti** oluşturulmalı (Figma'da çizilip `react-native-svg` ile), hazır ikon kütüphanesinden **birebir alınmamalı**.
- Kalp ikonu mockup'taki `HEART_SVG` path'i ile birebir eşleşmeli (dosyada mevcut, doğrudan kopyalanabilir).
- İkonlar her zaman `currentColor`/tema token'ı ile renklendirilmeli, sabit hex kodlanmamalı.

---

## 9. Açık/Koyu Tema Otomatik Geçiş Mekanizması

```ts
// packages/ui-tokens/src/useTheme.ts
import { useColorScheme } from 'react-native';
import { darkColors, lightColors } from './colors';

export function useThemeColors() {
  const scheme = useColorScheme(); // 'light' | 'dark' | null
  return scheme === 'light' ? lightColors : darkColors;
}
```

- Cihaz temasını **otomatik** takip eder (kullanıcı manuel geçiş isterse ileride bir `ThemeContext` override eklenebilir, ama MVP'de sistem temasını izlemek yeterli — bu tam olarak kullanıcının talep ettiği davranış: *"cihaz temasına göre otomatik olarak değişecek"*).
- Tüm bileşenler renk değerlerini doğrudan hardcode etmek yerine `useThemeColors()` üzerinden almalı ki tema değişince yeniden render tetiklensin.
- Status bar rengi de (`StatusBar` bileşeni, `barStyle`) temaya göre `light-content`/`dark-content` olarak değiştirilmeli.

---

## 10. Claude Code için Uygulama Talimatları

Bu, Faz 5'te yapılan `ui-tokens` ve paylaşılan bileşen kütüphanesi çalışmasının **üzerine yazılacak/güncellenecek** bir revizyon. Sırasıyla:

1. **`packages/ui-tokens/src/colors.ts`** — yukarıdaki §1.3'teki `darkColors`/`lightColors` objeleriyle mevcut token dosyasını değiştir (eski palet tamamen kaldırılacak, özellikle kahverengi/amber tonlar).
2. **`packages/ui-tokens/src/radius.ts`, `spacing.ts`, `typography.ts`, `motion.ts`** — §2, §3, §5, §6'daki değerlerle yeni dosyalar oluştur (yoksa).
3. **`packages/ui-tokens/src/useTheme.ts`** — §9'daki hook'u ekle; mobil app genelinde tema erişimi buradan yapılmalı.
4. **Font dosyaları** — Fraunces (400/500/600), Manrope (400/500/600/700/800), IBM Plex Mono (400/500/600) statik font dosyalarını `apps/mobile/assets/fonts` altına ekle, `react-native.config.js` ile link et, `google-fonts` reposundan indirilebilir.
5. **Paylaşılan bileşen kütüphanesi** (muhtemelen `packages/ui-components` veya mobil app içinde `src/components/ui`) — §7'deki 14 bileşeni bu token'ları kullanarak yeniden inşa et. Öncelik sırası: Button, Card, Input Field, Tab Bar (create butonu dahil), Locked/Paywall Card — bunlar en sık kullanılan ve en çok kullanıcıyla temas eden bileşenler.
6. **İkon seti** — §8 uyarınca özel SVG ikon bileşenleri oluştur (`react-native-svg` tabanlı); jenerik ikon paketi kaldırılmalı veya sadece yedek/az görünür yerlerde bırakılmalı.
7. **Mevcut ekranları göç ettir** — önceki Faz 1-5'te inşa edilen ekranlar (giriş, akış, profil/vitrin, KYC, abonelik) yeni token ve bileşenlere geçirilmeli. `nexora-design-final.html` dosyasındaki 6 ekran (§ üstte referans) birebir hedef görsel referans olarak kullanılmalı.
8. **Doğrulama** — her ekran hem `useColorScheme` 'light' hem 'dark' simülasyonunda (iOS Simulator/Android Emulator ayarından) gözden geçirilmeli; hiçbir yerde eski palet (kahverengi/amber/keskin köşe) kalmamalı.

**Not:** Ödeme/IAP mimarisi (App Store vs iyzico ayrımı) bu revizyonun kapsamı dışında — o konu ayrıca ele alınacak, bu doküman sadece görsel/etkileşim tasarım sistemini kapsıyor. Ekran 4 ve 5'teki ödeme arayüzleri (`.plan-card`, invoice satırları) sadece **görsel bileşen** olarak inşa edilmeli; hangi ekranın App Store IAP'i, hangisinin iyzico web akışını kullanacağı ayrı bir kararla netleşecek.
