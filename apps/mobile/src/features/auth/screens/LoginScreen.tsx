import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { login, register } from "../../../services/authApi";
import { useAuthStore } from "../../../store/useAuthStore";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { FallingLetters } from "../components/FallingLetters";
import { ROLE_LABELS, CANDIDATE_ROLE_LIST, EMPLOYER_ROLE_LIST, type UserRole } from "../roleLabels";

// Figma O1 · Karşılama, O1b · Giriş, O2 · Hesap türü. Marka mavisi gradient zemin tema'dan bağımsız
// sabit; form kısmı alt sayfa (sheet) olarak tema yüzeyini kullanır.
type Mode = "welcome" | "login" | "registerRole" | "registerCredentials";
type RoleCategory = "candidate" | "employer";

const PASSWORD_HINT = "En az 8 karakter; en az bir büyük harf, bir küçük harf ve bir rakam içermeli";
const BRAND_TOP = "#1A2590";
const BRAND_MID = "#2E3FC4";
const BRAND_BOTTOM = "#1B2A9B";

function BrandBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="brand" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={BRAND_TOP} />
            <Stop offset="0.5" stopColor={BRAND_MID} />
            <Stop offset="1" stopColor={BRAND_BOTTOM} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#brand)" />
      </Svg>
    </View>
  );
}

// Karşılama'daki kart akışı — tamamen dekoratif. Kartlar yukarıdan aşağıya sürekli kayar, döngüde yeniden başlar.
interface FlowCard {
  title: string;
  sub?: string;
  subStyle?: "green" | "meta";
  phase: number; // döngüdeki başlangıç noktası (düzensiz aralıklar → kartlar arasında boşluk)
  side: "left" | "right";
  inset: number; // kenardan içeri kayma (px)
  scale: number; // boyut çeşitliliği
}

// Üst üste binmeme garantisi: sol ve sağ şerit yatayda birbirine girmez (her kart en fazla ekranın %44'ü,
// ölçek ≤ 1) ve aynı şeritteki kartlar arasındaki dikey mesafe her zaman kart boyundan büyüktür
// (şerit başına 3 kart, aralar ≥ %31 tur). Çeşitlilik: boyut, kenar payı ve düzensiz zamanlama.
const FLOW_CARDS: FlowCard[] = [
  { title: "Başvurun görüldü", phase: 0.0, side: "left", inset: 0, scale: 1.0 },
  { title: "Vakan 24 kez beğenildi", phase: 0.33, side: "left", inset: 8, scale: 0.82 },
  { title: "Görüşmeye davet edildin", sub: "Yarın 14:00 · Smile Klinik", subStyle: "meta", phase: 0.68, side: "left", inset: 3, scale: 0.92 },
  { title: "Diş Hekimi", sub: "Şeffaf · 25–35 bin TL", subStyle: "green", phase: 0.14, side: "right", inset: 6, scale: 0.88 },
  { title: "Vakalarını paylaş", sub: "Önce / sonra, meslektaşların yorumlasın.", subStyle: "meta", phase: 0.5, side: "right", inset: 0, scale: 0.95 },
  { title: "Ortodonti Uzmanı", sub: "Part-time · 40–55 bin TL", subStyle: "green", phase: 0.83, side: "right", inset: 8, scale: 0.8 },
];
const FLOW_PERIOD_MS = 22000;
const FLOW_CARD_HEIGHT = 64;

function FlowCardItem({ card, progress, areaHeight }: { card: FlowCard; progress: SharedValue<number>; areaHeight: number }) {
  const leftLane = card.side === "left";
  const phase = card.phase;
  const style = useAnimatedStyle(() => {
    const t = (progress.value + phase) % 1;
    const travel = areaHeight + FLOW_CARD_HEIGHT;
    const y = -FLOW_CARD_HEIGHT + t * travel;
    // Üst ve alt kenarda yumuşakça belirip kaybolur.
    const fade = Math.min(1, t / 0.12, (1 - t) / 0.12);
    return { opacity: Math.max(0, fade), transform: [{ translateY: y }, { scale: card.scale }] };
  });
  return (
    <Animated.View
      style={[
        styles.floatCard,
        styles.flowCard,
        leftLane ? { left: card.inset } : { right: card.inset },
        { transformOrigin: leftLane ? "left top" : "right top" },
        style,
      ]}
    >
      <Text style={styles.floatTitle}>{card.title}</Text>
      {card.sub ? <Text style={card.subStyle === "green" ? styles.floatGreen : styles.floatMeta}>{card.sub}</Text> : null}
    </Animated.View>
  );
}

function FloatingCards() {
  const [areaHeight, setAreaHeight] = useState(0);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: FLOW_PERIOD_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(progress);
  }, [progress]);
  return (
    <View style={styles.collage} pointerEvents="none" onLayout={(event) => setAreaHeight(event.nativeEvent.layout.height)}>
      {areaHeight > 0
        ? FLOW_CARDS.map((card) => <FlowCardItem key={card.title} card={card} progress={progress} areaHeight={areaHeight} />)
        : null}
    </View>
  );
}

export function LoginScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const setSession = useAuthStore((state) => state.setSession);

  const [mode, setMode] = useState<Mode>("welcome");
  const [category, setCategory] = useState<RoleCategory>("candidate");
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function goTo(next: Mode) {
    setError(null);
    setMode(next);
  }

  function resetToWelcome() {
    setMode("welcome");
    setSelectedRole(null);
    setPasswordConfirm("");
    setError(null);
  }

  async function handleLogin() {
    setLoading(true);
    setError(null);
    try {
      const result = await login(email, password);
      setSession(result);
    } catch (err) {
      setError(getApiErrorMessage(err, "Giriş başarısız"));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    if (!selectedRole) {
      return;
    }
    if (displayName.trim().length < 2) {
      setError(isEmployerRole ? "Kurum adını yaz" : "Ad ve soyadını yaz");
      return;
    }
    if (password !== passwordConfirm) {
      setError("Şifreler eşleşmiyor");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await register(email, password, selectedRole, { displayName: displayName.trim(), city: city.trim() || undefined, inviteCode: inviteCode.trim() || undefined });
      setSession(result);
    } catch (err) {
      setError(getApiErrorMessage(err, "Kayıt başarısız"));
    } finally {
      setLoading(false);
    }
  }

  const isEmployerRole = category === "employer";
  const roleList = category === "candidate" ? CANDIDATE_ROLE_LIST : EMPLOYER_ROLE_LIST;

  if (mode === "welcome") {
    return (
      <View style={styles.root}>
        <BrandBackground />
        <View style={[styles.welcome, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
          <Text style={styles.logo}>dentsocia</Text>
          <FloatingCards />
          <View>
            <Text style={styles.headline}>Elinin işi{"\n"}görünsün.</Text>
            <Text style={styles.lead}>Vakalarını göster. Şartları açık ilanlara başvur. Meslektaşlarınla aynı yerde ol.</Text>
            <Pressable style={styles.primaryCta} onPress={() => goTo("registerRole")} accessibilityRole="button">
              <Text style={styles.primaryCtaText}>Aramıza katıl</Text>
            </Pressable>
            <Pressable style={styles.secondaryCta} onPress={() => goTo("login")} accessibilityRole="button">
              <Text style={styles.secondaryCtaText}>Giriş yap</Text>
            </Pressable>
            <Text style={styles.legal}>Devam ederek kullanım koşullarını kabul edersin.</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <BrandBackground />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.sheetTop, { paddingTop: insets.top + spacing.md }]}>
          <Pressable onPress={resetToWelcome} accessibilityRole="button" accessibilityLabel="Karşılamaya dön">
            <Text style={styles.logo}>dentsocia</Text>
          </Pressable>
        </View>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
        <FallingLetters color={colors.accentBlue} />
        <ScrollView
          contentContainerStyle={[styles.sheetContent, { paddingBottom: insets.bottom + spacing.lg }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical={false}
          bounces={false}
        >

          {mode === "login" ? (
            <>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Tekrar hoş geldin.</Text>
              <Text style={[styles.sheetLead, { color: colors.textSecondary }]}>Kaldığın yerden devam et.</Text>

              <Input
                label="E-posta"
                style={styles.field}
                placeholder="ornek@mail.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
              <Input label="Şifre" style={styles.field} placeholder="Şifre" secureTextEntry value={password} onChangeText={setPassword} />

              {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

              <Button label="Giriş yap" fullWidth loading={loading} onPress={handleLogin} style={styles.stackGap} />

              <Pressable style={styles.linkButton} onPress={() => goTo("registerRole")} accessibilityRole="button">
                <Text style={[styles.linkText, { color: colors.textSecondary }]}>
                  Hesabın yok mu? <Text style={{ color: colors.accentBlue, fontWeight: "700" }}>Aramıza katıl</Text>
                </Text>
              </Pressable>
            </>
          ) : null}

          {mode === "registerRole" ? (
            <>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Nasıl katılmak istersin?</Text>
              <Text style={[styles.sheetLead, { color: colors.textSecondary }]}>Hesap türünü seç, sonra bilgilerini gir.</Text>

              <View style={styles.categoryRow}>
                {(["candidate", "employer"] as const).map((item) => {
                  const active = category === item;
                  return (
                    <Pressable
                      key={item}
                      style={[
                        styles.categoryButton,
                        { borderColor: active ? colors.accentBlue : colors.border, backgroundColor: active ? colors.iceBg : colors.surface },
                      ]}
                      onPress={() => {
                        setCategory(item);
                        setSelectedRole(null);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={[styles.categoryButtonText, { color: active ? colors.accentBlue : colors.textSecondary }]}>
                        {item === "candidate" ? "Adayım" : "Kurumum"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.roleWrap}>
                {roleList.map((role) => {
                  const isSelected = selectedRole === role;
                  return (
                    <Pressable
                      key={role}
                      style={[
                        styles.roleChip,
                        { borderColor: isSelected ? colors.accentBlue : colors.border, backgroundColor: isSelected ? colors.iceBg : colors.surface },
                      ]}
                      onPress={() => setSelectedRole(role)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text style={[styles.roleChipText, { color: isSelected ? colors.accentBlue : colors.textPrimary }]}>
                        {ROLE_LABELS[role]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Button
                label="Devam et"
                fullWidth
                disabled={!selectedRole}
                onPress={() => goTo("registerCredentials")}
                style={styles.stackGap}
              />

              <Pressable style={styles.linkButton} onPress={() => goTo("login")} accessibilityRole="button">
                <Text style={[styles.linkText, { color: colors.textSecondary }]}>Zaten hesabın var mı? Giriş yap</Text>
              </Pressable>
            </>
          ) : null}

          {mode === "registerCredentials" && selectedRole ? (
            <>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Hesabını oluştur</Text>
              <Text style={[styles.sheetLead, { color: colors.textSecondary }]}>{ROLE_LABELS[selectedRole]} olarak katılıyorsun.</Text>

              <Input
                label={isEmployerRole ? "Kurum adı" : "Ad soyad"}
                style={styles.field}
                placeholder={isEmployerRole ? "Örn. Pırlanta Diş Kliniği" : "Örn. Ayşe Yılmaz"}
                autoCapitalize="words"
                value={displayName}
                onChangeText={setDisplayName}
              />
              <Input label="Şehir" style={styles.field} placeholder="Örn. İzmir" autoCapitalize="words" value={city} onChangeText={setCity} />
              <Input label="Davet kodu (varsa)" style={styles.field} placeholder="Davet e-postandaki kod" autoCapitalize="none" autoCorrect={false} value={inviteCode} onChangeText={setInviteCode} />
              <Input
                label="E-posta"
                style={styles.field}
                placeholder="ornek@mail.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
              <Input label="Şifre" style={styles.field} placeholder="Şifre" secureTextEntry value={password} onChangeText={setPassword} />
              <Input
                label="Şifre (tekrar)"
                style={styles.field}
                placeholder="Şifre (tekrar)"
                secureTextEntry
                value={passwordConfirm}
                onChangeText={setPasswordConfirm}
                hint={PASSWORD_HINT}
              />

              {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

              <Button label="Kayıt ol" fullWidth loading={loading} onPress={handleRegister} style={styles.stackGap} />

              <Pressable style={styles.linkButton} onPress={() => goTo("registerRole")} accessibilityRole="button">
                <Text style={[styles.linkText, { color: colors.textSecondary }]}>Hesap türünü değiştir</Text>
              </Pressable>
            </>
          ) : null}
        </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BRAND_TOP },
  flex: { flex: 1 },
  welcome: { flex: 1, justifyContent: "space-between", paddingHorizontal: spacing.lg },
  logo: { color: "#FFFFFF", fontSize: 22, fontWeight: "800", textAlign: "center", letterSpacing: -0.4 },
  collage: { flex: 1, marginVertical: spacing.md },
  floatCard: { position: "absolute", backgroundColor: "rgba(255,255,255,0.96)", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, maxWidth: 230 },
  flowCard: { top: 0, maxWidth: "44%", minHeight: 44 },
  flowLeft: { left: 0 },
  flowRight: { right: 0 },
  floatTitle: { fontSize: 13, fontWeight: "700", color: "#111827" },
  floatGreen: { fontSize: 12, fontWeight: "700", color: "#16A34A", marginTop: 2 },
  floatMeta: { fontSize: 12, color: "#4B5563", marginTop: 2 },
  headline: { color: "#FFFFFF", fontSize: 38, lineHeight: 42, fontWeight: "800", letterSpacing: -0.8 },
  lead: { color: "rgba(255,255,255,0.82)", fontSize: 14, lineHeight: 20, marginTop: spacing.sm, marginBottom: spacing.lg },
  primaryCta: { backgroundColor: "#FFFFFF", height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  primaryCtaText: { color: BRAND_BOTTOM, fontSize: 15, fontWeight: "800" },
  secondaryCta: { backgroundColor: "rgba(255,255,255,0.16)", height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", marginTop: 10 },
  secondaryCtaText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  legal: { color: "rgba(255,255,255,0.6)", fontSize: 11, textAlign: "center", marginTop: spacing.md },
  sheetTop: { paddingBottom: spacing.md },
  // Tam ekran form: kart alt kenara kadar uzanır, içerik dikeyde ortalanır (taşarsa kaydırılır).
  sheet: { flex: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" },
  sheetContent: { flexGrow: 1, justifyContent: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  sheetTitle: { fontSize: 26, lineHeight: 31, fontWeight: "800" },
  sheetLead: { fontSize: 13, marginTop: 4, marginBottom: spacing.lg },
  field: { marginBottom: spacing.md },
  stackGap: { marginTop: spacing.xs, marginBottom: spacing.sm },
  error: { marginBottom: spacing.sm },
  linkButton: { alignItems: "center", paddingVertical: spacing.sm },
  linkText: { fontSize: 13.5 },
  categoryRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  categoryButton: { flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: 999, borderWidth: 1 },
  categoryButtonText: { fontSize: 14, fontWeight: "700" },
  roleWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg },
  roleChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 9 },
  roleChipText: { fontSize: 14, fontWeight: "600" },
});
