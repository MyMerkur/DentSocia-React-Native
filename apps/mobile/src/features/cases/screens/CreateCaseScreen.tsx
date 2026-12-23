import { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { useNavigation, type NavigationProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, Check, ChevronLeft, Plus } from "lucide-react-native";
import { launchImageLibrary } from "react-native-image-picker";
import { getApiErrorMessage, uploadFileToPresignedUrl } from "@dentsocia/api-client";
import type { MicroCompetencyTag } from "@dentsocia/shared-constants";
import { radii, spacing, typography } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { BrandSpinner } from "../../../components/BrandSpinner";
import {
  createCase,
  updateDraft,
  publishDraft,
  requestImageUploadUrl,
  generateCaseDraft,
  type CaseImageInput,
  type CaseItem,
  type CaseStage,
} from "../../../services/caseApi";
import { TagPicker } from "../../../components/TagPicker";
import { Input } from "../../../components/Input";
import { Button } from "../../../components/Button";
import { Card } from "../../../components/Card";
import { InstagramImportModal } from "../components/InstagramImportModal";
import { DraftsModal } from "../components/DraftsModal";
import type { MainTabParamList } from "../../../navigation/MainTabNavigator";

// Figma H10: Öncesi + Sonrası büyük kutular, "Ara aşama" ayrı küçük kutu.
const STAGES: { key: CaseStage; label: string }[] = [
  { key: "before", label: "Öncesi" },
  { key: "after", label: "Sonrası" },
  { key: "during", label: "Ara aşama" },
];

const STEP_COUNT = 3;
type Step = 1 | 2 | 3;

export function CreateCaseScreen() {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const [step, setStep] = useState<Step>(1);
  const [consentGiven, setConsentGiven] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [draftsVisible, setDraftsVisible] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const thumbnailStyle = { backgroundColor: colors.surfaceElevated };
  const removeBadgeStyle = { backgroundColor: colors.danger };
  const removeBadgeTextStyle = { color: colors.textPrimary };
  const addThumbnailButtonStyle = { borderColor: colors.border };
  const addThumbnailTextStyle = { color: colors.textSecondary };
  const errorStyle = { color: colors.danger };
  const successStyle = { color: colors.success };
  const labelStyle = { color: colors.textPrimary };
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [specialties, setSpecialties] = useState<MicroCompetencyTag[]>([]);
  const [images, setImages] = useState<(CaseImageInput & { previewUri: string })[]>([]);
  const [uploadingStage, setUploadingStage] = useState<CaseStage | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [captionText, setCaptionText] = useState("");
  const [draftSourceImages, setDraftSourceImages] = useState<(CaseImageInput & { previewUri: string })[]>([]);
  const [uploadingDraftImage, setUploadingDraftImage] = useState(false);
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [instagramModalVisible, setInstagramModalVisible] = useState(false);

  async function handleSelectInstagramMedia(media: { mediaUrl: string; caption: string }) {
    setInstagramModalVisible(false);
    setUploadingDraftImage(true);
    setDraftError(null);
    try {
      const { uploadUrl, storageKey } = await requestImageUploadUrl("image/jpeg");
      await uploadFileToPresignedUrl(uploadUrl, media.mediaUrl, "image/jpeg");
      setDraftSourceImages((current) => [...current, { storageKey, stage: "before", previewUri: media.mediaUrl }]);
      if (!captionText && media.caption) {
        setCaptionText(media.caption);
      }
    } catch (err) {
      setDraftError(getApiErrorMessage(err, "Instagram fotoğrafı yüklenemedi"));
    } finally {
      setUploadingDraftImage(false);
    }
  }

  async function handleAddDraftSourceImage() {
    const result = await launchImageLibrary({ mediaType: "photo", quality: 0.8 });
    const asset = result.assets?.[0];
    if (!asset?.uri) {
      return;
    }

    const contentType = asset.type === "image/png" ? "image/png" : "image/jpeg";

    setUploadingDraftImage(true);
    setDraftError(null);
    try {
      const { uploadUrl, storageKey } = await requestImageUploadUrl(contentType);
      await uploadFileToPresignedUrl(uploadUrl, asset.uri, contentType);
      setDraftSourceImages((current) => [...current, { storageKey, stage: "before", previewUri: asset.uri! }]);
    } catch (err) {
      setDraftError(getApiErrorMessage(err, "Fotoğraf yüklenemedi"));
    } finally {
      setUploadingDraftImage(false);
    }
  }

  function handleRemoveDraftSourceImage(index: number) {
    setDraftSourceImages((current) => current.filter((_, i) => i !== index));
  }

  async function handleGenerateDraft() {
    setGeneratingDraft(true);
    setDraftError(null);
    try {
      const draft = await generateCaseDraft({
        storageKeys: draftSourceImages.map((image) => image.storageKey),
        captionText: captionText || undefined,
      });
      setTitle(draft.title);
      setDescription(draft.description);
      setSpecialties(draft.specialties);
      setImages((current) => [...current, ...draftSourceImages]);
      setDraftSourceImages([]);
      setCaptionText("");
      setSuccessMessage("Taslak oluşturuldu, düzenleyip paylaşabilirsin.");
    } catch (err) {
      setDraftError(getApiErrorMessage(err, "Taslak oluşturulamadı"));
    } finally {
      setGeneratingDraft(false);
    }
  }

  async function handleAddImage(stage: CaseStage) {
    const result = await launchImageLibrary({ mediaType: "photo", quality: 0.8 });
    const asset = result.assets?.[0];
    if (!asset?.uri) {
      return;
    }

    const contentType = asset.type === "image/png" ? "image/png" : "image/jpeg";

    setUploadingStage(stage);
    setError(null);
    try {
      const { uploadUrl, storageKey } = await requestImageUploadUrl(contentType);
      await uploadFileToPresignedUrl(uploadUrl, asset.uri, contentType);
      setImages((current) => [...current, { storageKey, stage, previewUri: asset.uri! }]);
    } catch (err) {
      setError(getApiErrorMessage(err, "Fotoğraf yüklenemedi"));
    } finally {
      setUploadingStage(null);
    }
  }

  function handleRemoveImage(index: number) {
    setImages((current) => current.filter((_, i) => i !== index));
  }

  function resetForm() {
    setTitle("");
    setDescription("");
    setSpecialties([]);
    setImages([]);
    setConsentGiven(false);
    setEditingDraftId(null);
    setStep(1);
  }

  function currentInput(status: "draft" | "published") {
    return {
      title,
      description: description || undefined,
      specialties,
      images: images.map(({ storageKey, stage }) => ({ storageKey, stage })),
      status,
    };
  }

  // Figma H10 "Taslak olarak kaydet" — yarım kalan vakayı sonradan Taslaklar'dan tamamlamak için.
  async function handleSaveDraft() {
    setSavingDraft(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const input = { ...currentInput("draft"), title: title.trim() || "Başlıksız taslak" };
      if (editingDraftId) {
        await updateDraft(editingDraftId, input);
      } else {
        await createCase(input);
      }
      resetForm();
      setSuccessMessage("Taslak kaydedildi. Taslaklar'dan devam edebilirsin.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Taslak kaydedilemedi"));
    } finally {
      setSavingDraft(false);
    }
  }

  function handleResumeDraft(draft: CaseItem) {
    setEditingDraftId(draft.id);
    setTitle(draft.title === "Başlıksız taslak" ? "" : draft.title);
    setDescription(draft.description);
    setSpecialties(draft.specialties as MicroCompetencyTag[]);
    setImages(
      draft.images
        .filter((image): image is typeof image & { storageKey: string } => Boolean(image.storageKey))
        .map((image) => ({ storageKey: image.storageKey, stage: image.stage, previewUri: image.url })),
    );
    setConsentGiven(false);
    setStep(1);
    setError(null);
    setSuccessMessage(null);
    setDraftsVisible(false);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      if (editingDraftId) {
        await updateDraft(editingDraftId, currentInput("draft"));
        await publishDraft(editingDraftId);
      } else {
        await createCase(currentInput("published"));
      }
      resetForm();
      setSuccessMessage("Vaka paylaşıldı. Akıştan görebilirsin.");
      navigation.navigate("Flow");
    } catch (err) {
      setError(getApiErrorMessage(err, "Vaka paylaşılamadı"));
    } finally {
      setSubmitting(false);
    }
  }

  const canContinue = step === 1 ? true : step === 2 ? title.trim().length > 0 : consentGiven;

  function handleCancel() {
    resetForm();
    navigation.navigate("Flow");
  }

  function handleNext() {
    if (step < STEP_COUNT) {
      setStep((step + 1) as Step);
    } else {
      handleSubmit();
    }
  }

  function renderStageBox(stage: { key: CaseStage; label: string }, large: boolean) {
    const stageImages = images.map((image, index) => ({ image, index })).filter(({ image }) => image.stage === stage.key);
    const first = stageImages[0];
    const uploading = uploadingStage === stage.key;
    return (
      <View key={stage.key} style={large ? styles.stageLarge : styles.stageSmall}>
        {first ? (
          <View style={styles.stageFill}>
            <Image source={{ uri: first.image.previewUri }} style={[styles.stageImage, thumbnailStyle]} />
            <Text style={styles.stageBadge}>{stage.label}</Text>
            <TouchableOpacity style={[styles.removeBadge, removeBadgeStyle]} onPress={() => handleRemoveImage(first.index)}>
              <Text style={[styles.removeBadgeText, removeBadgeTextStyle]}>×</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Pressable
            style={[styles.stageEmpty, { borderColor: colors.borderStrong, backgroundColor: colors.surface }]}
            onPress={() => handleAddImage(stage.key)}
            disabled={uploadingStage !== null}
            accessibilityRole="button"
            accessibilityLabel={`${stage.label} fotoğrafı ekle`}
          >
            {uploading ? (
              <BrandSpinner size={18} />
            ) : large ? (
              <>
                <Camera size={22} color={colors.textSecondary} />
                <Text style={[styles.stageEmptyText, { color: colors.textSecondary }]}>{stage.label}ni ekle</Text>
              </>
            ) : (
              <>
                <Plus size={18} color={colors.textSecondary} />
                <Text style={[styles.stageEmptyText, { color: colors.textSecondary }]}>{stage.label}</Text>
              </>
            )}
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        {step === 1 ? (
          <Pressable onPress={handleCancel} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.cancel, { color: colors.accentBlue }]}>Vazgeç</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => setStep((step - 1) as Step)}
            hitSlop={8}
            style={[styles.backButton, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Geri"
          >
            <ChevronLeft size={18} color={colors.textPrimary} />
          </Pressable>
        )}
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Yeni vaka</Text>
        <Text style={[styles.stepCount, { color: colors.textSecondary }]}>{step}/{STEP_COUNT}</Text>
      </View>
      <View style={styles.progress}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={[styles.progressBar, { backgroundColor: n <= step ? colors.accentBlue : colors.borderStrong }]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {step === 1 ? (
          <>
            <Pressable onPress={() => setDraftsVisible(true)} style={styles.draftsLink} accessibilityRole="button">
              <Text style={[styles.draftsLinkText, { color: colors.accentBlue }]}>Taslaklarım</Text>
            </Pressable>
            <Text style={[styles.heading, labelStyle]}>Öncesi ve sonrası</Text>
            <Text style={[styles.subheading, { color: colors.textSecondary }]}>En az iki fotoğraf. Gerisini sonra da ekleyebilirsin.</Text>
            <View style={styles.stageRow}>
              {renderStageBox(STAGES[0]!, true)}
              {renderStageBox(STAGES[1]!, true)}
            </View>
            <View style={styles.stageRowSmall}>{renderStageBox(STAGES[2]!, false)}</View>

            <Card style={styles.aiDraftSection}>
              <Text style={[styles.label, labelStyle]}>Instagram gönderisinden taslak oluştur (eğitmen)</Text>
              <Input
                style={[styles.field, styles.multiline]}
                placeholder="Instagram açıklaması (opsiyonel)"
                value={captionText}
                onChangeText={setCaptionText}
                multiline
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnailRow}>
                {draftSourceImages.map((image, index) => (
                  <View key={image.storageKey} style={styles.thumbnailWrapper}>
                    <Image source={{ uri: image.previewUri }} style={[styles.thumbnail, thumbnailStyle]} />
                    <TouchableOpacity style={[styles.removeBadge, removeBadgeStyle]} onPress={() => handleRemoveDraftSourceImage(index)}>
                      <Text style={[styles.removeBadgeText, removeBadgeTextStyle]}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity
                  style={[styles.addThumbnailButton, addThumbnailButtonStyle]}
                  onPress={handleAddDraftSourceImage}
                  disabled={uploadingDraftImage}
                >
                  {uploadingDraftImage ? <BrandSpinner size={16} /> : <Text style={[styles.addThumbnailText, addThumbnailTextStyle]}>+ Ekle</Text>}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.addThumbnailButton, addThumbnailButtonStyle]}
                  onPress={() => setInstagramModalVisible(true)}
                  disabled={uploadingDraftImage}
                >
                  <Text style={[styles.addThumbnailText, addThumbnailTextStyle]}>Instagram</Text>
                </TouchableOpacity>
              </ScrollView>
              {draftError ? <Text style={[styles.error, errorStyle]}>{draftError}</Text> : null}
              <Button
                label="Taslak oluştur"
                onPress={handleGenerateDraft}
                loading={generatingDraft}
                disabled={draftSourceImages.length === 0}
                fullWidth
                style={styles.draftButton}
              />
            </Card>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={[styles.heading, labelStyle]}>Vaka bilgileri</Text>
            <Input label="Vaka başlığı" style={styles.field} placeholder="Örn. Tam ağız zirkonyum restorasyon" value={title} onChangeText={setTitle} />
            <Text style={[styles.label, labelStyle]}>İşlem türü ve yetkinlikler</Text>
            <TagPicker selected={specialties} onChange={setSpecialties} />
            <Input
              label="Kısa açıklama"
              style={[styles.field, styles.multiline, styles.descriptionField]}
              placeholder="İleri madde kaybı olan hastada…"
              value={description}
              onChangeText={setDescription}
              multiline
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={[styles.heading, labelStyle]}>Hasta rızası</Text>
            <Text style={[styles.subheading, { color: colors.textSecondary }]}>
              Vakayı paylaşmadan önce hastanın görselleri kullanmana izin verdiğini onayla.
            </Text>
            <Pressable
              style={[styles.consentCard, { backgroundColor: colors.surface, borderColor: consentGiven ? colors.accentBlue : colors.border }]}
              onPress={() => setConsentGiven((current) => !current)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consentGiven }}
            >
              <View style={[styles.checkbox, { borderColor: consentGiven ? colors.accentBlue : colors.borderStrong, backgroundColor: consentGiven ? colors.accentBlue : "transparent" }]}>
                {consentGiven ? <Check size={14} color="#FFFFFF" /> : null}
              </View>
              <Text style={[styles.consentText, labelStyle]}>
                Hastadan, görsellerin bu vaka kapsamında paylaşılması için yazılı rıza aldım.
              </Text>
            </Pressable>
          </>
        ) : null}

        {error ? <Text style={[styles.error, errorStyle]}>{error}</Text> : null}
        {successMessage ? <Text style={[styles.success, successStyle]}>{successMessage}</Text> : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: tabInset + spacing.sm, borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <Button
          label={step === STEP_COUNT ? "Paylaş" : "Devam"}
          onPress={handleNext}
          loading={submitting}
          disabled={!canContinue}
          fullWidth
        />
        <Pressable onPress={handleSaveDraft} disabled={savingDraft || submitting} style={styles.draftSave} accessibilityRole="button">
          <Text style={[styles.draftSaveText, { color: colors.accentBlue, opacity: savingDraft ? 0.5 : 1 }]}>Taslak olarak kaydet</Text>
        </Pressable>
      </View>
      <DraftsModal
        visible={draftsVisible}
        onClose={() => setDraftsVisible(false)}
        onResume={handleResumeDraft}
        onNew={() => {
          resetForm();
          setDraftsVisible(false);
        }}
      />
      <InstagramImportModal
        visible={instagramModalVisible}
        onClose={() => setInstagramModalVisible(false)}
        onSelect={handleSelectInstagramMedia}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, minHeight: 44 },
  cancel: { fontSize: 14, fontWeight: "600" },
  backButton: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  stepCount: { fontSize: 13, minWidth: 32, textAlign: "right" },
  progress: { flexDirection: "row", gap: 6, paddingHorizontal: spacing.md, marginTop: spacing.sm },
  progressBar: { flex: 1, height: 3, borderRadius: 2 },
  heading: { fontSize: 24, lineHeight: 30, fontWeight: "800" },
  subheading: { fontSize: 13, marginTop: 4, marginBottom: spacing.md },
  stageRow: { flexDirection: "row", gap: spacing.sm },
  stageRowSmall: { flexDirection: "row", marginTop: spacing.sm, marginBottom: spacing.md },
  stageLarge: { flex: 1, aspectRatio: 0.78 },
  stageSmall: { width: 96, height: 72 },
  stageFill: { flex: 1 },
  stageImage: { width: "100%", height: "100%", borderRadius: 16 },
  stageBadge: { position: "absolute", left: 8, bottom: 8, color: "#FFFFFF", fontSize: 11, fontWeight: "600", backgroundColor: "rgba(0,0,0,0.45)", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, overflow: "hidden" },
  stageEmpty: { flex: 1, borderRadius: 16, borderWidth: 1.5, borderStyle: "dashed", alignItems: "center", justifyContent: "center", gap: 6 },
  stageEmptyText: { fontSize: 12, fontWeight: "600" },
  descriptionField: { marginTop: spacing.md },
  consentCard: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1.5, borderRadius: 16, padding: 14 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  consentText: { flex: 1, fontSize: 13, lineHeight: 19 },
  draftsLink: { alignSelf: "flex-end", marginBottom: spacing.xs },
  draftsLinkText: { fontSize: 13, fontWeight: "700" },
  draftSave: { alignItems: "center", paddingVertical: spacing.sm },
  draftSaveText: { fontSize: 13, fontWeight: "700" },
  footer: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  container: {
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  aiDraftSection: {
    marginBottom: spacing.lg,
  },
  draftButton: {
    marginTop: spacing.sm,
  },
  field: {
    marginBottom: spacing.md,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
  },
  stageSection: {
    marginTop: spacing.md,
  },
  thumbnailRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  thumbnailWrapper: {
    position: "relative",
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: radii.sm,
  },
  removeBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBadgeText: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.sizes.sm,
  },
  addThumbnailButton: {
    width: 72,
    height: 72,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  addThumbnailText: {
    fontSize: typography.sizes.xs,
  },
  error: {
    marginTop: spacing.lg,
    textAlign: "center",
  },
  success: {
    marginTop: spacing.lg,
    textAlign: "center",
  },
  submitButton: {
    marginTop: spacing.lg,
  },
});
