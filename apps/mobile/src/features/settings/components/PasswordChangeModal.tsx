import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { useAuthStore } from "../../../store/useAuthStore";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { confirmPasswordChange, requestPasswordChangeCode } from "../../../services/authApi";
import { SettingsScaffold } from "./SettingsScaffold";

interface PasswordChangeModalProps {
  visible: boolean;
  onClose: () => void;
  email: string;
}

const RESEND_SECONDS = 60;
const POLICY_HINT = "En az 8 karakter; büyük harf, küçük harf ve rakam içermeli.";

// Ayarlar · Şifre değiştir — 1) e-postaya doğrulama kodu gönder, 2) kod + yeni şifre ile onayla.
export function PasswordChangeModal({ visible, onClose, email }: PasswordChangeModalProps) {
  const { colors } = useTheme();
  const setSession = useAuthStore((state) => state.setSession);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendCode() {
    setSending(true);
    setError(null);
    try {
      await requestPasswordChangeCode();
      setCodeSent(true);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(getApiErrorMessage(err, "Kod gönderilemedi"));
    } finally {
      setSending(false);
    }
  }

  async function confirm() {
    if (!/^\d{6}$/.test(code)) return setError("Doğrulama kodu 6 haneli olmalı");
    if (newPassword !== repeat) return setError("Şifreler eşleşmiyor");
    setSaving(true);
    setError(null);
    try {
      // Sunucu diğer oturumları kapatır; bu cihaza yeni oturum verir.
      setSession(await confirmPasswordChange(code, newPassword));
      setDone(true);
      setTimeout(onClose, 1200);
    } catch (err) {
      setError(getApiErrorMessage(err, "Şifre değiştirilemedi"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsScaffold visible={visible} title="Şifre değiştir" onClose={onClose}>
      {done ? (
        <Text style={[styles.success, { color: colors.success }]}>Şifren değiştirildi. Diğer cihazlardaki oturumların kapatıldı.</Text>
      ) : !codeSent ? (
        <>
          <Text style={[styles.lead, { color: colors.textSecondary }]}>
            Güvenliğin için şifre değişikliğini e-postayla doğruluyoruz. {email} adresine 6 haneli bir kod göndereceğiz.
          </Text>
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
          <Button label="Doğrulama kodu gönder" onPress={sendCode} loading={sending} fullWidth />
        </>
      ) : (
        <>
          <Text style={[styles.lead, { color: colors.textSecondary }]}>{email} adresine gönderilen 6 haneli kodu gir ve yeni şifreni belirle.</Text>
          <Input label="Doğrulama kodu" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} style={styles.field} />
          <Input label="Yeni şifre" value={newPassword} onChangeText={setNewPassword} secureTextEntry autoCapitalize="none" style={styles.field} />
          <Text style={[styles.hint, { color: colors.textTertiary }]}>{POLICY_HINT}</Text>
          <Input label="Yeni şifre (tekrar)" value={repeat} onChangeText={setRepeat} secureTextEntry autoCapitalize="none" style={styles.field} />
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
          <Button label="Şifreyi değiştir" onPress={confirm} loading={saving} fullWidth />
          <Button
            label={cooldown > 0 ? `Kodu tekrar gönder (${cooldown})` : "Kodu tekrar gönder"}
            onPress={sendCode}
            loading={sending}
            disabled={cooldown > 0}
            variant="secondary"
            fullWidth
            style={styles.resend}
          />
        </>
      )}
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: 14, lineHeight: 20, marginBottom: spacing.lg },
  field: { marginBottom: spacing.md },
  hint: { fontSize: 11.5, marginTop: -spacing.xs, marginBottom: spacing.md },
  error: { marginBottom: spacing.sm },
  success: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  resend: { marginTop: spacing.sm },
});
