import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { updateShowcase, type UserProfile } from "../../../services/profileApi";
import { SettingsScaffold } from "./SettingsScaffold";

interface AccountInfoModalProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile;
  onUpdated: (profile: UserProfile) => void;
}

// Figma O13 · Hesap bilgileri — e-posta (salt okunur) ve herkese açık profil alanları.
export function AccountInfoModal({ visible, onClose, profile, onUpdated }: AccountInfoModalProps) {
  const { colors } = useTheme();
  const [displayName, setDisplayName] = useState("");
  const [title, setTitle] = useState("");
  const [workplace, setWorkplace] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setDisplayName(profile.showcase.displayName);
    setTitle(profile.showcase.title);
    setWorkplace(profile.showcase.workplace);
    setCity(profile.showcase.city);
    setBio(profile.showcase.bio);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      onUpdated(await updateShowcase({ displayName, title, workplace, city, bio }));
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Kaydedilemedi"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsScaffold visible={visible} title="Hesap bilgileri" onClose={onClose}>
      <Input label="E-posta" value={profile.email} editable={false} style={styles.field} />
      <Input label="Ad soyad / kurum adı" value={displayName} onChangeText={setDisplayName} style={styles.field} />
      <Input label="Unvan" value={title} onChangeText={setTitle} style={styles.field} />
      <Input label="Çalıştığı yer" value={workplace} onChangeText={setWorkplace} style={styles.field} />
      <Input label="Şehir" value={city} onChangeText={setCity} style={styles.field} />
      <Input label="Hakkında" value={bio} onChangeText={setBio} multiline maxLength={500} style={[styles.field, styles.bio]} />
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <Button label="Kaydet" onPress={save} loading={saving} fullWidth />
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.md },
  bio: { minHeight: 90, textAlignVertical: "top" },
  error: { marginBottom: spacing.sm },
});
