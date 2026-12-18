import { StepsIndicator } from '../../../components/StepsIndicator';
import { ModalShell } from '../../../components/ModalShell';
import { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { pick, types } from '@react-native-documents/picker';
import {
  getApiErrorMessage,
  uploadFileToPresignedUrl,
} from '@dentsocia/api-client';
import type { MicroCompetencyTag } from '@dentsocia/shared-constants';
import { radii, spacing, typography } from '@dentsocia/ui-tokens';
import { useTheme } from '../../../store/useThemeStore';
import { BrandSpinner } from '../../../components/BrandSpinner';
import {
  createCase,
  requestImageUploadUrl,
  generateCaseDraft,
  type CaseImageInput,
  type CaseStage,
} from '../../../services/caseApi';
import { TagPicker } from '../../../components/TagPicker';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { InstagramImportModal } from '../components/InstagramImportModal';
import { getCaseDrafts, saveCaseDraft, deleteCaseDraft, type CaseDraftItem } from '../../../services/caseApi';

const STAGES: { key: CaseStage; label: string }[] = [
  { key: 'before', label: 'Öncesi' },
  { key: 'during', label: 'Orta' },
  { key: 'after', label: 'Sonrası' },
];

export function CreateCaseScreen() {
  const [designStep, setDesignStep] = useState(0);
  const [draftsVisible, setDraftsVisible] = useState(false);
  const [drafts, setDrafts] = useState<CaseDraftItem[]>([]);
  const [draftId, setDraftId] = useState<string | undefined>();
  const [savingDraft, setSavingDraft] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [consentDocument, setConsentDocument] = useState<{ storageKey: string; name: string } | null>(null);
  const [uploadingConsent, setUploadingConsent] = useState(false);
  const [sharingScope, setSharingScope] = useState<'colleagues' | 'public'>('colleagues');
  const [draftPageVisible, setDraftPageVisible] = useState(false);
  const { colors } = useTheme();
  const thumbnailStyle = { backgroundColor: colors.surfaceElevated };
  const removeBadgeStyle = { backgroundColor: colors.danger };
  const removeBadgeTextStyle = { color: colors.textPrimary };
  const addThumbnailButtonStyle = { borderColor: colors.border };
  const addThumbnailTextStyle = { color: colors.textSecondary };
  const errorStyle = { color: colors.danger };
  const successStyle = { color: colors.success };
  const labelStyle = { color: colors.textPrimary };
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [specialties, setSpecialties] = useState<MicroCompetencyTag[]>([]);
  const [images, setImages] = useState<
    (CaseImageInput & { previewUri: string })[]
  >([]);
  const [uploadingStage, setUploadingStage] = useState<CaseStage | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [captionText, setCaptionText] = useState('');
  const [draftSourceImages, setDraftSourceImages] = useState<
    (CaseImageInput & { previewUri: string })[]
  >([]);
  const [uploadingDraftImage, setUploadingDraftImage] = useState(false);
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [instagramModalVisible, setInstagramModalVisible] = useState(false);

  useEffect(() => { getCaseDrafts().then(setDrafts).catch(() => setDrafts([])); }, []);

  async function handleSaveDraft() {
    setSavingDraft(true);
    try {
      const saved = await saveCaseDraft({ title, description, specialties, images: images.map(({storageKey,stage})=>({storageKey,stage})), patientConsentConfirmed: consentConfirmed, consentDocumentKey: consentDocument?.storageKey, sharingScope });
      setDraftId(saved.id);
      setDrafts(current => [saved, ...current.filter(item => item.id !== saved.id)]);
      setSuccessMessage('Taslağın kaydedildi. Daha sonra devam edebilirsin.');
    } catch (err) { setError(getApiErrorMessage(err, 'Taslak kaydedilemedi')); }
    finally { setSavingDraft(false); }
  }

  function resumeDraft(draft: CaseDraftItem) {
    setDraftId(draft.id);
    setTitle(draft.title ?? '');
    setDescription(draft.description ?? '');
    setSpecialties(draft.specialties ?? []);
    setImages(draft.images.map(image => ({storageKey:image.storageKey,stage:image.stage,previewUri:image.url ?? ''})));
    setConsentConfirmed(draft.patientConsentConfirmed ?? false);
    setConsentDocument(draft.consentDocumentKey ? { storageKey: draft.consentDocumentKey, name: 'Yüklenmiş rıza formu.pdf' } : null);
    setSharingScope(draft.sharingScope ?? 'colleagues');
    setDesignStep(0);
    setDraftsVisible(false);
  }

  async function removeDraft(id: string) {
    try { await deleteCaseDraft(id); setDrafts(current => current.filter(item => item.id !== id)); if (draftId === id) setDraftId(undefined); }
    catch (err) { setError(getApiErrorMessage(err, 'Taslak silinemedi')); }
  }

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

  async function handleUploadConsentDocument() {
    try {
      const [file] = await pick({ type: [types.pdf], mode: 'import' });
      if (!file?.uri) return;
      if (file.type && file.type !== 'application/pdf') {
        setError('Yalnızca PDF formatındaki rıza formu eklenebilir.');
        return;
      }
      if (file.size && file.size > 10 * 1024 * 1024) {
        setError('Rıza formu en fazla 10 MB olabilir.');
        return;
      }
      setUploadingConsent(true);
      setError(null);
      const { uploadUrl, storageKey } = await requestImageUploadUrl('application/pdf');
      await uploadFileToPresignedUrl(uploadUrl, file.uri, 'application/pdf');
      setConsentDocument({ storageKey, name: file.name ?? 'Hasta rıza formu.pdf' });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Rıza formu yüklenemedi'));
    } finally {
      setUploadingConsent(false);
    }
  }

  async function handleSubmit() {
    if (!consentConfirmed || !consentDocument) {
      setError('Vaka görsellerini paylaşmak için imzalı rıza formunu ekleyip onaylamalısın.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await createCase({
        title,
        description: description || undefined,
        specialties,
        images: images.map(({ storageKey, stage }) => ({ storageKey, stage })),
        patientConsentConfirmed: consentConfirmed,
        consentDocumentKey: consentDocument.storageKey,
        sharingScope,
      });
      if (draftId) { await deleteCaseDraft(draftId).catch(() => undefined); setDrafts(current => current.filter(item => item.id !== draftId)); setDraftId(undefined); }
      setTitle("");
      setDescription("");
      setSpecialties([]);
      setImages([]);
      setConsentConfirmed(false);
      setConsentDocument(null);
      setSharingScope('colleagues');
      setSuccessMessage("Vaka paylaşıldı. Ana akıştan görebilirsin.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Vaka paylaşılamadı"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.container}>
        <StepsIndicator
          steps={['İçerik', 'Görseller', 'Son kontrol']}
          activeIndex={designStep}
        />
        <TouchableOpacity accessibilityRole="button" onPress={() => setDraftsVisible(true)} style={styles.draftsLink}><Text style={[styles.draftsLinkText,{color:colors.accentBlue}]}>Taslaklarım · {drafts.length}</Text></TouchableOpacity>
        {designStep === 0 ? (
          <>
            <Text style={[styles.pageTitle, labelStyle]}>Vakanı paylaş.</Text>
            <Button
              label="Instagram’dan taslak oluştur"
              variant="secondary"
              onPress={() => setDraftPageVisible(true)}
              style={styles.field}
            />

            <Input
              style={styles.field}
              placeholder="Vaka başlığı"
              value={title}
              onChangeText={setTitle}
            />
            <Input
              style={[styles.field, styles.multiline]}
              placeholder="Açıklama"
              value={description}
              onChangeText={setDescription}
              multiline
            />

            <Text style={[styles.label, labelStyle]}>İlgili yetkinlikler</Text>
            <TagPicker selected={specialties} onChange={setSpecialties} />
          </>
        ) : null}
        {designStep === 1 ? (
          <>
            <Text style={[styles.pageTitle, labelStyle]}>
              Süreci görsellerle anlat.
            </Text>
            {STAGES.map(stage => (
              <View key={stage.key} style={styles.stageSection}>
                <Text style={[styles.label, labelStyle]}>{stage.label}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbnailRow}
                >
                  {images
                    .map((image, index) => ({ image, index }))
                    .filter(({ image }) => image.stage === stage.key)
                    .map(({ image, index }) => (
                      <View
                        key={image.storageKey}
                        style={styles.thumbnailWrapper}
                      >
                        <Image
                          source={{ uri: image.previewUri }}
                          style={[styles.thumbnail, thumbnailStyle]}
                        />
                        <TouchableOpacity
                          style={[styles.removeBadge, removeBadgeStyle]}
                          onPress={() => handleRemoveImage(index)}
                        >
                          <Text
                            style={[
                              styles.removeBadgeText,
                              removeBadgeTextStyle,
                            ]}
                          >
                            ×
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  <TouchableOpacity
                    style={[styles.addThumbnailButton, addThumbnailButtonStyle]}
                    onPress={() => handleAddImage(stage.key)}
                    disabled={uploadingStage !== null}
                  >
                    {uploadingStage === stage.key ? (
                      <BrandSpinner size={16} />
                    ) : (
                      <Text
                        style={[styles.addThumbnailText, addThumbnailTextStyle]}
                      >
                        + Ekle
                      </Text>
                    )}
                  </TouchableOpacity>
                </ScrollView>
              </View>
            ))}
          </>
        ) : null}
        {designStep === 2 ? (
          <View>
            <Text style={[styles.pageTitle, labelStyle]}>Hasta rızası</Text>
            <Text style={[styles.reviewBody,{color:colors.textSecondary}]}>İmzalı bilgilendirilmiş onam formunu PDF olarak ekle ve hastanın rızasını doğrula.</Text>
            <TouchableOpacity accessibilityRole="button" disabled={uploadingConsent} onPress={handleUploadConsentDocument} style={[styles.scopeCard,{backgroundColor:colors.surface,borderColor:colors.border,marginTop:16}]}>
              <Text style={{fontSize:20,color:colors.accentBlue}}>▤</Text>
              <View style={{flex:1}}><Text style={[styles.scopeTitle,labelStyle]}>{uploadingConsent ? 'PDF yükleniyor…' : consentDocument ? consentDocument.name : 'Rıza formu PDF ekle'}</Text><Text style={[styles.consentCopy,{color:colors.textSecondary}]}>{consentDocument ? 'Dosya yüklendi · başka dosya seçmek için dokun' : 'PDF, en fazla 10 MB'}</Text></View>
              <Text style={{color:colors.accentBlue,fontSize:12,fontWeight:'700'}}>{consentDocument ? 'Değiştir' : 'Ekle'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:consentConfirmed}} onPress={()=>setConsentConfirmed(value=>!value)} style={[styles.consentCard,{backgroundColor:consentConfirmed?colors.iceBg:colors.surface,borderColor:consentConfirmed?colors.accentBlue:colors.border}]}><View style={[styles.consentCheck,{borderColor:consentConfirmed?colors.accentBlue:colors.border,backgroundColor:consentConfirmed?colors.accentBlue:'transparent'}]}>{consentConfirmed?<Text style={{color:colors.surface,fontWeight:'700'}}>✓</Text>:null}</View><View style={{flex:1}}><Text style={[styles.label,labelStyle]}>Hasta rızası alındı</Text><Text style={[styles.consentCopy,{color:colors.textSecondary}]}>Hastanın kimliğini açığa çıkaran bilgi ve görselleri kaldırdım.</Text></View></TouchableOpacity>
            <Text style={[styles.label,labelStyle]}>Paylaşım kapsamı</Text>
            {([['colleagues','Meslektaşlarla paylaşım','Yalnızca doğrulanmış diş hekimliği profesyonelleri görür'],['public','Toplulukla paylaşım','DentSocia hesabı olan tüm üyeler görebilir']] as const).map(([key,title,copy])=><TouchableOpacity key={key} accessibilityRole="radio" accessibilityState={{checked:sharingScope===key}} onPress={()=>setSharingScope(key)} style={[styles.scopeCard,{backgroundColor:colors.surface,borderColor:sharingScope===key?colors.accentBlue:colors.border}]}><View style={[styles.radio,{borderColor:sharingScope===key?colors.accentBlue:colors.border}]}>{sharingScope===key?<View style={[styles.radioDot,{backgroundColor:colors.accentBlue}]}/>:null}</View><View style={{flex:1}}><Text style={[styles.scopeTitle,labelStyle]}>{title}</Text><Text style={[styles.consentCopy,{color:colors.textSecondary}]}>{copy}</Text></View></TouchableOpacity>)}
            <Text style={[styles.label,labelStyle,{marginTop:18}]}>{title || 'Vaka önizleme'}</Text>
            <Text style={[styles.reviewBody, labelStyle]}>{description}</Text>
            <Text style={[styles.label, labelStyle]}>
              {specialties.join(' · ')}
            </Text>
            {images.map(image => (
              <View key={image.storageKey}>
                <Text style={[styles.label, labelStyle]}>
                  {STAGES.find(stage => stage.key === image.stage)?.label}
                </Text>
                <Image
                  source={{ uri: image.previewUri }}
                  style={styles.reviewImage}
                />
              </View>
            ))}
          </View>
        ) : null}
        {error ? <Text style={[styles.error, errorStyle]}>{error}</Text> : null}
        {successMessage ? (
          <Text style={[styles.success, successStyle]}>{successMessage}</Text>
        ) : null}

        {designStep > 0 ? (
          <Button
            label="Önceki adım"
            variant="secondary"
            onPress={() => setDesignStep(designStep - 1)}
          />
        ) : null}
        {designStep < 2 ? (
          <Button
            label={designStep === 0 ? 'Görsellere geç →' : 'Önizlemeyi gör →'}
            onPress={() => setDesignStep(designStep + 1)}
            style={styles.submitButton}
          />
        ) : (
          <Button
            label="Paylaş"
            onPress={handleSubmit}
            loading={submitting}
            fullWidth
            style={styles.submitButton}
          />
        )}
        <Button label={savingDraft ? 'Kaydediliyor…' : draftId ? 'Taslağı güncelle' : 'Taslak olarak kaydet'} variant="secondary" onPress={handleSaveDraft} loading={savingDraft} style={styles.saveDraftButton} />
      </ScrollView>
      <ModalShell visible={draftsVisible} onClose={()=>setDraftsVisible(false)}>
        <Text style={[styles.pageTitle,labelStyle]}>Taslaklar ve ilerleme</Text>
        <Text style={[styles.consentCopy,{color:colors.textSecondary,marginBottom:14}]}>Kaydettiğin vakalara kaldığın yerden devam et.</Text>
        {drafts.length ? drafts.map(draft=><View key={draft.id} style={[styles.draftRow,{backgroundColor:colors.surface,borderColor:colors.border}]}><TouchableOpacity onPress={()=>resumeDraft(draft)} style={{flex:1}}><Text style={[styles.draftTitle,labelStyle]}>{draft.title || 'Başlıksız vaka taslağı'}</Text><Text style={[styles.consentCopy,{color:colors.textSecondary}]}>{draft.images.length} görsel · {new Date(draft.updatedAt).toLocaleDateString('tr-TR')}</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={()=>removeDraft(draft.id)}><Text style={{color:colors.danger,fontSize:11}}>Sil</Text></TouchableOpacity></View>) : <Text style={[styles.consentCopy,{color:colors.textSecondary}]}>Henüz kaydedilmiş taslak yok.</Text>}
      </ModalShell>
      <ModalShell
        visible={draftPageVisible}
        onClose={() => setDraftPageVisible(false)}
      >
        <Button
          label="← Vaka formuna dön"
          variant="ghost"
          onPress={() => setDraftPageVisible(false)}
        />
        <ScrollView>
          {' '}
          <Card style={styles.aiDraftSection}>
            <Text style={[styles.label, labelStyle]}>
              Instagram’dan vaka taslağı · Eğitmen
            </Text>
            <Input
              style={[styles.field, styles.multiline]}
              placeholder="Instagram açıklaması (opsiyonel)"
              value={captionText}
              onChangeText={setCaptionText}
              multiline
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbnailRow}
            >
              {draftSourceImages.map((image, index) => (
                <View key={image.storageKey} style={styles.thumbnailWrapper}>
                  <Image
                    source={{ uri: image.previewUri }}
                    style={[styles.thumbnail, thumbnailStyle]}
                  />
                  <TouchableOpacity
                    style={[styles.removeBadge, removeBadgeStyle]}
                    onPress={() => handleRemoveDraftSourceImage(index)}
                  >
                    <Text
                      style={[styles.removeBadgeText, removeBadgeTextStyle]}
                    >
                      ×
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity
                style={[styles.addThumbnailButton, addThumbnailButtonStyle]}
                onPress={handleAddDraftSourceImage}
                disabled={uploadingDraftImage}
              >
                {uploadingDraftImage ? (
                  <BrandSpinner size={16} />
                ) : (
                  <Text
                    style={[styles.addThumbnailText, addThumbnailTextStyle]}
                  >
                    + Ekle
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.addThumbnailButton, addThumbnailButtonStyle]}
                onPress={() => setInstagramModalVisible(true)}
                disabled={uploadingDraftImage}
              >
                <Text style={[styles.addThumbnailText, addThumbnailTextStyle]}>
                  Instagram
                </Text>
              </TouchableOpacity>
            </ScrollView>
            {draftError ? (
              <Text style={[styles.error, errorStyle]}>{draftError}</Text>
            ) : null}
            <Button
              label="Taslak Oluştur"
              onPress={handleGenerateDraft}
              loading={generatingDraft}
              disabled={draftSourceImages.length === 0}
              fullWidth
              style={styles.draftButton}
            />
          </Card>
        </ScrollView>
      </ModalShell>
      <InstagramImportModal
        visible={instagramModalVisible}
        onClose={() => setInstagramModalVisible(false)}
        onSelect={handleSelectInstagramMedia}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pageTitle: {
    fontSize: 25,
    fontWeight: '700',
    lineHeight: 33,
    marginBottom: 22,
  },
  reviewBody: { fontSize: 13, lineHeight: 23, marginBottom: 20 },
  reviewImage: {
    width: '100%',
    aspectRatio: 1.3,
    borderRadius: 16,
    marginVertical: 14,
  },
  container: {
    padding: spacing.md,
    paddingBottom: 36,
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
    textAlignVertical: 'top',
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
    fontFamily: 'Manrope-Regular',
  },
  stageSection: {
    marginTop: spacing.md,
  },
  thumbnailRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  thumbnailWrapper: {
    position: 'relative',
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: radii.sm,
  },
  removeBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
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
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addThumbnailText: {
    fontSize: typography.sizes.xs,
  },
  error: {
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  success: {
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  submitButton: {
    marginTop: spacing.lg,
  },
  draftsLink: { alignSelf: 'flex-end', paddingVertical: 8 },
  draftsLinkText: { fontFamily: 'Manrope-Bold', fontSize: 11 },
  consentCard: { borderWidth: 1, borderRadius: 14, padding: 13, flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 14 },
  consentCheck: { width: 21, height: 21, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  consentCopy: { fontSize: 10, lineHeight: 16 },
  scopeCard: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 },
  radio: { width: 19, height: 19, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 9, height: 9, borderRadius: 5 },
  scopeTitle: { fontFamily: 'Manrope-Bold', fontSize: 11, marginBottom: 3 },
  draftRow: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  draftTitle: { fontFamily: 'Manrope-Bold', fontSize: 12, marginBottom: 4 },
  saveDraftButton: { marginTop: spacing.sm },
});
