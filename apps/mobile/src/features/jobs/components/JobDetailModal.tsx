import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { PopPressable } from "../../../components/PopPressable";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bookmark, ChevronLeft, ChevronRight, Flag } from "lucide-react-native";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { TopWash } from "../../../components/TopWash";
import { Button } from "../../../components/Button";
import { ReportModal } from "../../../components/ReportModal";
import type { JobItem } from "../../../services/jobApi";
import { getOrgProfile, type OrgProfile } from "../../../services/orgApi";
import { avatarColor, formatPayment, formatSalary, shortDays } from "../jobFormat";

interface JobDetailModalProps {
  job: JobItem | null;
  applied: boolean;
  onClose: () => void;
  saved: boolean;
  onToggleSave: () => void;
  onApply: () => void;
  onOpenEmployer: () => void;
}

// Figma H4 · İlan detayı — sıcak gradient, büyük işveren avatarı, "Şeffaf ilan" kartı,
// klinik olanakları ve sabit "Başvur" butonu. Başvuru sheet'i (H5) ApplyModal'dır.
export function JobDetailModal({ job, applied, saved, onToggleSave, onClose, onApply, onOpenEmployer }: JobDetailModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [reportVisible, setReportVisible] = useState(false);
  const [org, setOrg] = useState<OrgProfile | null>(null);
  const employerId = job?.employer.id;

  useEffect(() => {
    setOrg(null);
    if (!employerId) return;
    getOrgProfile(employerId)
      .then(setOrg)
      .catch(() => setOrg(null));
  }, [employerId]);

  if (!job) {
    return null;
  }

  const salary = formatSalary(job);
  const rows: { label: string; value: string }[] = [];
  if (job.paymentModel) rows.push({ label: "Ödeme", value: formatPayment(job) });
  if (salary) rows.push({ label: "Maaş", value: salary });
  if (job.workDays.length > 0) rows.push({ label: "Günler", value: shortDays(job.workDays) });
  if (job.workHoursStart && job.workHoursEnd) rows.push({ label: "Saat", value: `${job.workHoursStart}–${job.workHoursEnd}` });

  const subtitle = [job.workType, job.location].filter(Boolean).join(" · ");

  return (
    <SwipeBackModal visible animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <TopWash color="#F26B55" height={300} opacity={0.28} />
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: 120 }]}>
          <View style={styles.topRow}>
            <Pressable
              onPress={onClose}
              style={[styles.roundButton, { backgroundColor: colors.surface }]}
              accessibilityRole="button"
              accessibilityLabel="Geri"
            >
              <ChevronLeft size={20} color={colors.textPrimary} />
            </Pressable>
            <View style={styles.topActions}>
            <PopPressable onPress={onToggleSave} style={[styles.roundButton, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="İlanı kaydet">
              <Bookmark size={16} color={colors.textPrimary} fill={saved ? colors.textPrimary : "transparent"} />
            </PopPressable>
            <Pressable
              onPress={() => setReportVisible(true)}
              style={[styles.roundButton, { backgroundColor: colors.surface }]}
              accessibilityRole="button"
              accessibilityLabel="İlanı bildir"
            >
              <Flag size={16} color={colors.textPrimary} />
            </Pressable>
            </View>
          </View>

          <View style={styles.hero}>
            <View style={[styles.avatar, { backgroundColor: avatarColor(job.employer.displayName) }]}>
              <Text style={styles.avatarText}>{job.employer.displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <Pressable onPress={onOpenEmployer} style={styles.employerRow} accessibilityRole="button">
              <Text style={[styles.employer, { color: colors.textPrimary }]}>{job.employer.displayName}</Text>
              <ChevronRight size={14} color={colors.textPrimary} />
            </Pressable>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{job.title}</Text>
            {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
          </View>

          {job.isTransparent && rows.length > 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.cardTitle, { color: colors.success }]}>Şeffaf ilan</Text>
              {rows.map((row) => (
                <View key={row.label} style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: colors.textPrimary }]}>{row.label}</Text>
                  <Text style={[styles.detailValue, { color: colors.textSecondary }]}>{row.value}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {org && org.postHireVerificationStats.yesCount + org.postHireVerificationStats.noCount > 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.cardTitle, { color: colors.success }]}>
                Şartlar gerçekleşti {org.postHireVerificationStats.yesCount} / {org.postHireVerificationStats.yesCount + org.postHireVerificationStats.noCount}
              </Text>
              <Text style={[styles.description, { color: colors.textSecondary }]}>
                İşe giren hekimlere 3 ay sonra "ilandaki şartlar gerçekleşti mi?" diye sorulur; bu oran onların yanıtlarıdır.
              </Text>
            </View>
          ) : null}

          {job.clinicAmenities.length > 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Klinik olanakları</Text>
              <View style={styles.chipRow}>
                {job.clinicAmenities.map((item) => (
                  <View key={item} style={[styles.chip, { backgroundColor: colors.iceBg }]}>
                    <Text style={[styles.chipText, { color: colors.accentBlue }]}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {job.description ? (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Açıklama</Text>
              <Text style={[styles.description, { color: colors.textSecondary }]}>{job.description}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm, backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <Button label={applied ? "Başvuruldu" : "Başvur"} onPress={onApply} disabled={applied} fullWidth />
        </View>
      </View>
      <ReportModal visible={reportVisible} onClose={() => setReportVisible(false)} targetType="job" targetId={job.id} />
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.md },
  topActions: { flexDirection: "row", gap: 8 },
  topRow: { flexDirection: "row", justifyContent: "space-between" },
  roundButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  hero: { alignItems: "center", marginTop: spacing.sm, marginBottom: spacing.md },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 22, fontWeight: "800" },
  employerRow: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: spacing.sm },
  employer: { fontSize: 14, fontWeight: "700" },
  title: { fontSize: 30, lineHeight: 36, fontWeight: "800", marginTop: 4, textAlign: "center" },
  subtitle: { fontSize: 12, marginTop: 4, textAlign: "center" },
  card: { borderRadius: 16, padding: 14, marginTop: spacing.sm },
  cardTitle: { fontSize: 13, fontWeight: "800", marginBottom: 6 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 9 },
  detailLabel: { fontSize: 13, fontWeight: "600" },
  detailValue: { fontSize: 13 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  chipText: { fontSize: 12, fontWeight: "600" },
  description: { fontSize: 13, lineHeight: 19 },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
