import { useEffect, useState, type ReactElement } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, UserRound } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Avatar } from "../../../components/Avatar";
import { Button } from "../../../components/Button";
import { ModalShell } from "../../../components/ModalShell";
import { markJobFilled, type JobApplicantItem, type JobItem } from "../../../services/jobApi";

interface FillPositionSheetProps {
  visible: boolean;
  job: JobItem | null;
  applicants: JobApplicantItem[];
  onClose: () => void;
  onFilled: () => void;
}

const OUTSIDE = "outside";

// Figma K9 · Pozisyon doldu — "Pozisyonu kiminle doldurdun?" Kabul edilen adaylar + "Platform dışından biri".
// Seçilen aday işe giriş doğrulamasına (90 gün sonra) girer; platform dışı seçimde doğrulama planlanmaz.
export function FillPositionSheet({ visible, job, applicants, onClose, onFilled }: FillPositionSheetProps) {
  const { colors } = useTheme();
  const accepted = applicants.filter((item) => item.status === "accepted");
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setSelected(accepted[0]?.id ?? OUTSIDE);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  async function confirm() {
    if (!job || !selected) return;
    setSaving(true);
    setError(null);
    try {
      await markJobFilled(job.id, selected === OUTSIDE ? null : selected);
      onFilled();
    } catch (err) {
      setError(getApiErrorMessage(err, "İlan kapatılamadı"));
    } finally {
      setSaving(false);
    }
  }

  function option(key: string, active: boolean, leading: ReactElement, title: string, sub?: string) {
    return (
      <Pressable
        key={key}
        onPress={() => setSelected(key)}
        style={[styles.option, { backgroundColor: colors.surface, borderColor: active ? colors.accentBlue : "transparent" }]}
        accessibilityRole="radio"
      >
        {leading}
        <View style={styles.flex}>
          <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>{title}</Text>
          {sub ? <Text style={[styles.optionSub, { color: colors.textSecondary }]}>{sub}</Text> : null}
        </View>
        {active ? <Check size={18} color={colors.accentBlue} /> : <View style={[styles.radio, { borderColor: colors.borderStrong }]} />}
      </Pressable>
    );
  }

  const chosen = accepted.find((item) => item.id === selected);

  return (
    <ModalShell visible={visible} onClose={onClose} variant="sheet">
      <Text style={[styles.title, { color: colors.textPrimary }]}>Pozisyonu kiminle doldurdun?</Text>
      {job ? <Text style={[styles.sub, { color: colors.textSecondary }]}>{[job.title, job.workType].filter(Boolean).join(" · ")}</Text> : null}

      {accepted.map((item) =>
        option(
          item.id,
          selected === item.id,
          <Avatar name={item.applicant.displayName} imageUrl={item.applicant.avatarUrl} size="sm" />,
          item.applicant.displayName,
          "Görüşme yapıldı",
        ),
      )}
      {option(
        OUTSIDE,
        selected === OUTSIDE,
        <View style={[styles.outsideIcon, { backgroundColor: colors.surfaceElevated }]}>
          <UserRound size={16} color={colors.textSecondary} />
        </View>,
        "Platform dışından biri",
      )}

      <Text style={[styles.note, { color: colors.textSecondary }]}>
        {chosen
          ? `İlan kapanır. ${chosen.applicant.displayName} adlı kişiye 3 ay sonra ilandaki şartların gerçekleşip gerçekleşmediği sorulur.`
          : "İlan kapatılır; doğrulama sorusu gönderilmez."}
      </Text>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <Button label="İlanı kapat" onPress={confirm} loading={saving} fullWidth />
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: "800", textAlign: "center" },
  sub: { fontSize: 13, textAlign: "center", marginTop: 4, marginBottom: spacing.md },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 2, padding: 14, marginBottom: spacing.sm },
  flex: { flex: 1 },
  optionTitle: { fontSize: 15, fontWeight: "700" },
  optionSub: { fontSize: 12, marginTop: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5 },
  outsideIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  note: { fontSize: 12, textAlign: "center", lineHeight: 17, marginVertical: spacing.md },
  error: { textAlign: "center", marginBottom: spacing.sm },
});
