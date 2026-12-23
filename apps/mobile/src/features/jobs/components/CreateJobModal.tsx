import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import {
  JOB_POSITIONS,
  JOB_BRANCHES,
  JOB_WORK_TYPES,
  JOB_WEEKDAYS,
  JOB_PAYMENT_MODELS,
  JOB_EXPERIENCE_LEVELS,
  JOB_SALARY_TYPES,
  JOB_CLINIC_AMENITIES,
  type MicroCompetencyTag,
  type JobPosition,
  type JobBranch,
  type JobWorkType,
  type JobWeekday,
  type JobPaymentModel,
  type JobExperienceLevel,
  type JobSalaryType,
  type JobClinicAmenity,
} from "@dentsocia/shared-constants";
import { spacing, typography } from "@dentsocia/ui-tokens";
import { Input } from "../../../components/Input";
import { Button } from "../../../components/Button";
import { ChipSingleSelect, ChipMultiSelect } from "../../../components/ChipSelect";
import { createJob, type JobItem } from "../../../services/jobApi";
import { TagPicker } from "../../../components/TagPicker";
import { useTheme } from "../../../store/useThemeStore";

interface CreateJobModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (job: JobItem) => void;
}

const STEP_COUNT = 3;
const SGK_OPTIONS = ["SGK var", "SGK yok"] as const;

export function CreateJobModal({ visible, onClose, onCreated }: CreateJobModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [specialties, setSpecialties] = useState<MicroCompetencyTag[]>([]);
  const [position, setPosition] = useState<JobPosition | null>(null);
  const [branch, setBranch] = useState<JobBranch | null>(null);
  const [workType, setWorkType] = useState<JobWorkType | null>(null);
  const [workDays, setWorkDays] = useState<JobWeekday[]>([]);
  const [workHoursStart, setWorkHoursStart] = useState("");
  const [workHoursEnd, setWorkHoursEnd] = useState("");
  const [paymentModel, setPaymentModel] = useState<JobPaymentModel | null>(null);
  const [experienceLevel, setExperienceLevel] = useState<JobExperienceLevel | null>(null);
  const [sgkChoice, setSgkChoice] = useState<(typeof SGK_OPTIONS)[number] | null>(null);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [salaryType, setSalaryType] = useState<JobSalaryType | null>(null);
  const [premiumPercentage, setPremiumPercentage] = useState("");
  const [clinicAmenities, setClinicAmenities] = useState<JobClinicAmenity[]>([]);
  const [unitCount, setUnitCount] = useState("");
  const [employeeDentistCount, setEmployeeDentistCount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasSalary = salaryMin.length > 0 || salaryMax.length > 0;

  function resetForm() {
    setStep(1);
    setTitle("");
    setDescription("");
    setLocation("");
    setSpecialties([]);
    setPosition(null);
    setBranch(null);
    setWorkType(null);
    setWorkDays([]);
    setWorkHoursStart("");
    setWorkHoursEnd("");
    setPaymentModel(null);
    setExperienceLevel(null);
    setSgkChoice(null);
    setSalaryMin("");
    setSalaryMax("");
    setSalaryType(null);
    setPremiumPercentage("");
    setClinicAmenities([]);
    setUnitCount("");
    setEmployeeDentistCount("");
  }

  // Figma K3–K5: 3 adımlı sihirbaz. Her adım yalnızca kendi zorunlu alanlarını doğrular.
  function stepError(current: number): string | null {
    if (current === 1 && (title.trim().length < 3 || !position || !branch || !workType || workDays.length === 0)) {
      return "Başlık, pozisyon, branş, çalışma tipi ve en az bir gün zorunlu";
    }
    if (current === 2 && (!paymentModel || !experienceLevel || !sgkChoice)) {
      return "Ödeme modeli, tecrübe ve sigorta bilgisi zorunlu";
    }
    return null;
  }

  function handleNext() {
    const problem = stepError(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    if (step < STEP_COUNT) setStep(step + 1);
    else handleSubmit();
  }

  async function handleSubmit() {
    if (!position || !branch || !workType || workDays.length === 0 || !paymentModel || !experienceLevel || !sgkChoice) {
      setError("Lütfen tüm zorunlu alanları doldurun");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const job = await createJob({
        title,
        description,
        location,
        specialties,
        position,
        branch,
        workType,
        workDays,
        workHoursStart,
        workHoursEnd,
        paymentModel,
        experienceLevel,
        hasSgk: sgkChoice === "SGK var",
        salaryMin: salaryMin ? Number(salaryMin) : undefined,
        salaryMax: salaryMax ? Number(salaryMax) : undefined,
        salaryType: hasSalary ? (salaryType ?? undefined) : undefined,
        premiumPercentage: premiumPercentage ? Number(premiumPercentage) : undefined,
        clinicAmenities,
        unitCount: unitCount ? Number(unitCount) : undefined,
        employeeDentistCount: employeeDentistCount ? Number(employeeDentistCount) : undefined,
      });
      resetForm();
      onCreated(job);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "İlan oluşturulamadı"));
    } finally {
      setSubmitting(false);
    }
  }

  const salaryInputs = (
    <View style={styles.timeRow}>
      <Input style={styles.timeField} label="En az" placeholder="25000" value={salaryMin} onChangeText={setSalaryMin} keyboardType="numeric" />
      <Input style={styles.timeField} label="En çok" placeholder="35000" value={salaryMax} onChangeText={setSalaryMax} keyboardType="numeric" />
    </View>
  );

  return (
    <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.header}>
          <Pressable onPress={step === 1 ? onClose : () => setStep(step - 1)} accessibilityRole="button">
            <Text style={[styles.headerLink, { color: colors.textSecondary }]}>{step === 1 ? "Vazgeç" : "Geri"}</Text>
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Yeni ilan</Text>
          <Text style={[styles.headerLink, { color: colors.textSecondary }]}>{step} / {STEP_COUNT}</Text>
        </View>
        <View style={styles.progress}>
          {Array.from({ length: STEP_COUNT }, (_, index) => (
            <View key={index} style={[styles.bar, { backgroundColor: index < step ? colors.accentBlue : colors.borderStrong }]} />
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === 1 ? (
            <>
              <Input style={styles.field} placeholder="Pozisyon başlığı" value={title} onChangeText={setTitle} />
              <Input style={styles.field} placeholder="Şehir / ilçe" value={location} onChangeText={setLocation} />
              <ChipSingleSelect label="Pozisyon" options={JOB_POSITIONS} selected={position} onChange={setPosition} />
              <ChipSingleSelect label="Branş" options={JOB_BRANCHES} selected={branch} onChange={setBranch} />
              <ChipSingleSelect label="Çalışma tipi" options={JOB_WORK_TYPES} selected={workType} onChange={setWorkType} />
              <ChipMultiSelect label="Günler" options={JOB_WEEKDAYS} selected={workDays} onChange={setWorkDays} />
              <View style={styles.timeRow}>
                <Input style={styles.timeField} label="Başlangıç" placeholder="09:00" value={workHoursStart} onChangeText={setWorkHoursStart} />
                <Input style={styles.timeField} label="Bitiş" placeholder="18:00" value={workHoursEnd} onChangeText={setWorkHoursEnd} />
              </View>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <ChipSingleSelect label="Ödeme modeli" options={JOB_PAYMENT_MODELS} selected={paymentModel} onChange={setPaymentModel} />
              {salaryInputs}
              {hasSalary ? <ChipSingleSelect label="Maaş tipi" options={JOB_SALARY_TYPES} selected={salaryType} onChange={setSalaryType} /> : null}
              <Input style={styles.field} label="Prim yüzdesi" placeholder="20" value={premiumPercentage} onChangeText={setPremiumPercentage} keyboardType="numeric" />
              <View style={[styles.transparent, { backgroundColor: hasSalary ? colors.iceBg : colors.surface }]}>
                <View style={[styles.transparentIcon, { backgroundColor: hasSalary ? colors.success : colors.borderStrong }]}>
                  <Check size={16} color="#FFFFFF" />
                </View>
                <View style={styles.timeField}>
                  <Text style={[styles.label, { color: colors.textPrimary }]}>{hasSalary ? "Şeffaf ilan olacak" : "Maaş ekle, şeffaf ilan ol"}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Maaş bilgisi olan ilanlar listede üstte görünür.</Text>
                </View>
              </View>
              <ChipSingleSelect label="Tecrübe" options={JOB_EXPERIENCE_LEVELS} selected={experienceLevel} onChange={setExperienceLevel} />
              <ChipSingleSelect label="SGK" options={SGK_OPTIONS} selected={sgkChoice} onChange={setSgkChoice} />
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Input style={[styles.field, styles.multiline]} placeholder="Açıklama" value={description} onChangeText={setDescription} multiline />
              <Text style={[styles.label, { color: colors.textPrimary }]}>Aranan yetkinlikler</Text>
              <TagPicker selected={specialties} onChange={setSpecialties} />
              <ChipMultiSelect label="Klinik olanakları" options={JOB_CLINIC_AMENITIES} selected={clinicAmenities} onChange={setClinicAmenities} />
              <View style={styles.timeRow}>
                <Input style={styles.timeField} label="Ünit sayısı" placeholder="4" value={unitCount} onChangeText={setUnitCount} keyboardType="numeric" />
                <Input style={styles.timeField} label="Çalışan hekim sayısı" placeholder="2" value={employeeDentistCount} onChangeText={setEmployeeDentistCount} keyboardType="numeric" />
              </View>
            </>
          ) : null}

          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm, borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <Button label={step === STEP_COUNT ? "Yayınla" : "Devam"} onPress={handleNext} loading={submitting} fullWidth />
        </View>
      </View>
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  field: {
    marginBottom: spacing.md,
  },
  multiline: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
  },
  timeRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  timeField: {
    flex: 1,
  },
  error: {
    marginTop: spacing.sm,
  },
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  headerLink: { fontSize: 13, fontWeight: "600" },
  progress: { flexDirection: "row", gap: 6, paddingHorizontal: spacing.md, marginVertical: spacing.sm },
  bar: { flex: 1, height: 3, borderRadius: 2 },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  transparent: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 14, marginBottom: spacing.md },
  transparentIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  footer: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
