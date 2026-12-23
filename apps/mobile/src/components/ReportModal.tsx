import { useState } from "react";
import { StyleSheet, Text, type ViewStyle } from "react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing, typography } from "@dentsocia/ui-tokens";
import { useTheme } from "../store/useThemeStore";
import { ModalShell } from "./ModalShell";
import { Input } from "./Input";
import { Button } from "./Button";
import { ChipSingleSelect } from "./ChipSelect";
import { createReport } from "../services/reportApi";
import type { ReportTargetType, ReportReason } from "../services/adminApi";

interface ReportModalProps {
  visible: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
}

const SHEET_HEIGHT: ViewStyle = { maxHeight: "70%" };

const REASONS_BY_TARGET: Record<ReportTargetType, readonly ReportReason[]> = {
  job: ["wrong_info", "not_a_job", "discriminatory", "other"],
  case: ["inappropriate_content", "spam", "fraud", "other"],
  user: ["spam", "inappropriate_content", "fake_profile", "harassment", "fraud", "other"],
  message: ["spam", "harassment", "inappropriate_content", "other"],
};
const REASON_LABELS: Record<ReportReason, string> = {
  wrong_info: "İlandaki bilgiler yanlış",
  not_a_job: "Bu bir iş ilanı değil",
  discriminatory: "Ayrımcı veya uygunsuz ifade",
  spam: "Spam",
  inappropriate_content: "Uygunsuz İçerik",
  fake_profile: "Sahte Profil",
  harassment: "Taciz",
  fraud: "Dolandırıcılık",
  other: "Diğer",
};

// PRD v3 §5.1 — tek şikâyet altyapısı (Figma O12). Sebep listesi hedef türüne göre değişir;
// kullanım yerleri: kullanıcı profili, ilan detayı, vaka detayı.
export function ReportModal({ visible, onClose, targetType, targetId }: ReportModalProps) {
  const { colors } = useTheme();
  const reasons = REASONS_BY_TARGET[targetType];
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    if (!reason) {
      setError("Lütfen bir sebep seç");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createReport(targetType, targetId, reason, details || undefined);
      setDone(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Şikâyet gönderilemedi"));
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setReason(null);
    setDetails("");
    setDone(false);
    setError(null);
    onClose();
  }

  return (
    <ModalShell visible={visible} onClose={handleClose} variant="sheet" contentStyle={SHEET_HEIGHT}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{targetType === "job" ? "Bu ilanı neden bildiriyorsun?" : "Şikâyet Et"}</Text>

      {done ? (
        <>
          <Text style={[styles.doneText, { color: colors.textSecondary }]}>
            Şikâyetin alındı, ekibimiz en kısa sürede inceleyecek.
          </Text>
          <Button label="Kapat" onPress={handleClose} fullWidth />
        </>
      ) : (
        <>
          <ChipSingleSelect
            label="Sebep"
            options={reasons.map((value) => REASON_LABELS[value])}
            selected={reason ? REASON_LABELS[reason] : null}
            onChange={(label) => setReason(reasons.find((value) => REASON_LABELS[value] === label) ?? null)}
          />
          <Input
            style={styles.field}
            placeholder="Detay (opsiyonel)"
            value={details}
            onChangeText={setDetails}
            multiline
          />
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
          <Button label="Gönder" onPress={handleSubmit} loading={submitting} fullWidth />
        </>
      )}
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.md,
  },
  field: {
    marginBottom: spacing.md,
    minHeight: 70,
    textAlignVertical: "top",
  },
  error: {
    marginBottom: spacing.sm,
  },
  doneText: {
    fontSize: typography.sizes.sm,
    marginBottom: spacing.md,
  },
});
