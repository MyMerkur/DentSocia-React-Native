import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, Clock, Eye, Building2 } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { Skeleton } from "../../../components/Skeleton";
import { SettingsScaffold } from "../../settings/components/SettingsScaffold";
import {
  createEmploymentReview,
  deleteEmploymentReview,
  getMyEmploymentReviews,
  updateEmploymentReview,
  type EmploymentExperience,
  type EmploymentMilestone,
  type EmploymentReviewItem,
} from "../../../services/employmentReviewApi";

interface EmploymentReviewModalProps {
  visible: boolean;
  onClose: () => void;
  application: { id: string; orgName: string; jobTitle: string } | null;
}

const MILESTONES: { key: EmploymentMilestone; label: string; question: string }[] = [
  { key: "first_day", label: "İlk gün", question: "İlk günün nasıl geçti?" },
  { key: "month_1", label: "1. ay", question: "İlk ayın nasıl geçti?" },
  { key: "month_3", label: "3. ay", question: "İlk 3 ayın nasıl geçti?" },
];
const EXPERIENCES: { key: EmploymentExperience; label: string }[] = [
  { key: "better", label: "Beklediğimden iyi" },
  { key: "as_expected", label: "Beklediğim gibi" },
  { key: "harder", label: "Beklediğimden zor" },
];

// Figma H8 · İşe giriş yorumu (yazma) ve H8b · Yorum durumu (inceleme akışı).
export function EmploymentReviewModal({ visible, onClose, application }: EmploymentReviewModalProps) {
  const { colors } = useTheme();
  const [reviews, setReviews] = useState<EmploymentReviewItem[] | null>(null);
  const [milestone, setMilestone] = useState<EmploymentMilestone>("month_1");
  const [experience, setExperience] = useState<EmploymentExperience>("as_expected");
  const [comment, setComment] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !application) return;
    setReviews(null);
    setEditing(false);
    setError(null);
    getMyEmploymentReviews()
      .then(setReviews)
      .catch((err) => setError(getApiErrorMessage(err, "Yorumlar yüklenemedi")));
  }, [visible, application]);

  if (!application) return null;
  const existing = reviews?.find((item) => item.applicationId === application.id && item.milestone === milestone);
  const question = MILESTONES.find((item) => item.key === milestone)!.question;

  function startEdit(review: EmploymentReviewItem) {
    setExperience(review.experience);
    setComment(review.comment);
    setAnonymous(review.anonymous);
    setEditing(true);
  }

  async function submit() {
    if (!application) return;
    setSaving(true);
    setError(null);
    try {
      const saved = existing
        ? await updateEmploymentReview(existing.id, { experience, comment, anonymous })
        : await createEmploymentReview({ applicationId: application.id, milestone, experience, comment, anonymous });
      setReviews((current) => [saved, ...(current ?? []).filter((item) => item.id !== saved.id)]);
      setEditing(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Yorum gönderilemedi"));
    } finally {
      setSaving(false);
    }
  }

  async function remove(review: EmploymentReviewItem) {
    try {
      await deleteEmploymentReview(review.id);
      setReviews((current) => (current ?? []).filter((item) => item.id !== review.id));
    } catch (err) {
      setError(getApiErrorMessage(err, "Yorum kaldırılamadı"));
    }
  }

  const showStatus = existing && !editing;
  const steps = existing
    ? [
        { icon: Check, title: "Gönderildi", sub: new Date(existing.createdAt).toLocaleDateString("tr-TR"), done: true },
        { icon: Clock, title: "Dentsocia inceliyor", sub: "Genelde 1–2 gün", done: existing.status !== "pending" },
        { icon: Eye, title: "Klinik görüyor", sub: "Yanıt yazabilir, değiştiremez", done: existing.status === "published" },
        { icon: Building2, title: "Klinik sayfasında yayınlanır", sub: existing.status === "rejected" ? "Yorum yayınlanmadı" : "İnceleme bitince", done: existing.status === "published" },
      ]
    : [];

  return (
    <SettingsScaffold visible={visible} title={showStatus ? "Yorum durumu" : application.orgName} onClose={onClose}>
      <View style={styles.tabs}>
        {MILESTONES.map((item) => {
          const active = item.key === milestone;
          return (
            <Pressable
              key={item.key}
              onPress={() => { setMilestone(item.key); setEditing(false); }}
              style={[styles.tab, { backgroundColor: active ? colors.textPrimary : colors.surface }]}
              accessibilityRole="button"
            >
              <Text style={[styles.tabText, { color: active ? colors.background : colors.textPrimary }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {!reviews && !error ? <Skeleton height={160} radius={16} /> : null}
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      {reviews && showStatus && existing ? (
        <>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>Yorumun {existing.status === "published" ? "yayında" : existing.status === "rejected" ? "yayınlanmadı" : "incelemede"}</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>Aynı anda Dentsocia'ya ve kliniğe ulaştı.</Text>
          <View style={[styles.quote, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>{existing.anonymous ? "İSİMSİZ" : "İSİMLE"} · {MILESTONES.find((m) => m.key === existing.milestone)?.label.toUpperCase()}</Text>
            <Text style={[styles.quoteText, { color: colors.textPrimary }]}>{existing.comment || EXPERIENCES.find((e) => e.key === existing.experience)?.label}</Text>
          </View>
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <View key={step.title} style={styles.step}>
                <View style={[styles.stepIcon, { backgroundColor: step.done ? colors.iceBg : colors.surface }]}>
                  <Icon size={16} color={step.done ? colors.success : colors.textTertiary} />
                </View>
                <View>
                  <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{step.title}</Text>
                  <Text style={[styles.sub, { color: colors.textSecondary }]}>{step.sub}</Text>
                </View>
              </View>
            );
          })}
          <Text style={[styles.sub, styles.center, { color: colors.textTertiary }]}>Yayından sonra kaldırılabilir.</Text>
          {existing.status === "pending" ? <Button label="Yorumu düzenle" onPress={() => startEdit(existing)} fullWidth variant="secondary" /> : null}
          <Pressable onPress={() => remove(existing)} style={styles.removeLink} accessibilityRole="button">
            <Text style={[styles.sub, { color: colors.danger }]}>Yorumu kaldır</Text>
          </Pressable>
        </>
      ) : null}

      {reviews && !showStatus ? (
        <>
          <Text style={[styles.label, { color: colors.textSecondary }]}>YORUMUN NASIL GÖRÜNSÜN?</Text>
          {[
            { value: false, title: "İsimsiz", sub: "Doğrulanmış çalışan olarak" },
            { value: true, title: "İsimle", sub: "Profil adınla" },
          ].map((option) => {
            const selected = anonymous === !option.value;
            return (
              <Pressable
                key={option.title}
                onPress={() => setAnonymous(!option.value)}
                style={[styles.option, { borderColor: selected ? colors.accentBlue : colors.border, backgroundColor: colors.surface }]}
                accessibilityRole="radio"
              >
                <View>
                  <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>{option.title}</Text>
                  <Text style={[styles.sub, { color: colors.textSecondary }]}>{option.sub}</Text>
                </View>
                {selected ? <Check size={18} color={colors.accentBlue} /> : null}
              </Pressable>
            );
          })}

          <Text style={[styles.heading, { color: colors.textPrimary }]}>{question}</Text>
          <View style={styles.chips}>
            {EXPERIENCES.map((item) => {
              const active = experience === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setExperience(item.key)}
                  style={[styles.chip, { borderColor: active ? colors.accentBlue : colors.border, backgroundColor: active ? colors.iceBg : "transparent" }]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.chipText, { color: active ? colors.accentBlue : colors.textPrimary }]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Input value={comment} onChangeText={setComment} multiline maxLength={500} placeholder="Deneyimini kısaca anlat" style={styles.input} />
          <Text style={[styles.sub, { color: colors.textSecondary }]}>Yayınlanmadan önce Dentsocia inceler. Klinik de görür ve yanıt yazabilir.</Text>
          <View style={styles.submit}>
            <Button label="İncelemeye gönder" onPress={submit} loading={saving} fullWidth />
          </View>
        </>
      ) : null}
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", gap: 8, marginBottom: spacing.md },
  tab: { paddingHorizontal: 16, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  tabText: { fontSize: 13, fontWeight: "700" },
  heading: { fontSize: 22, fontWeight: "800", marginTop: spacing.md },
  sub: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  center: { textAlign: "center", marginVertical: spacing.md },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginBottom: spacing.sm },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1.5, borderRadius: 14, padding: 14, marginBottom: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: spacing.sm },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, height: 34, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  input: { minHeight: 90, textAlignVertical: "top" },
  submit: { marginTop: spacing.lg },
  quote: { borderRadius: 14, padding: 14, marginTop: spacing.md, marginBottom: spacing.sm },
  quoteText: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  step: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  stepIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  stepTitle: { fontSize: 14, fontWeight: "700" },
  removeLink: { alignItems: "center", paddingVertical: spacing.md },
  error: { textAlign: "center", marginBottom: spacing.sm },
});
