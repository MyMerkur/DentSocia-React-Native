import { DetailDisclosure } from '../../../components/DetailDisclosure';
import { ModalShell } from '../../../components/ModalShell';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import {
  getApiErrorMessage,
  uploadFileToPresignedUrl,
} from '@dentsocia/api-client';
import { EMPLOYER_ROLES } from '@dentsocia/shared-constants';
import { fontFamilies, spacing, typographyPresets } from '@dentsocia/ui-tokens';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ShieldCheck,
  GraduationCap,
  Building2,
} from 'lucide-react-native';
import {
  AuthButton as Button,
  AuthInput as Input,
  AuthHeading,
  useAuthColors,
} from '../../auth/components/AuthDesign';
import { Badge, type BadgeVariant } from '../../../components/Badge';
import { SkeletonRow } from '../../../components/Skeleton';
import { getMe, type UserProfile } from '../../../services/profileApi';
import {
  requestKycUploadUrl,
  confirmKycUpload,
  listKycDocuments,
  type KycDocumentItem,
  type KycDocumentType,
} from '../../../services/kycApi';

interface KycModalProps {
  visible: boolean;
  onClose: () => void;
}

const DOCUMENT_LABELS: Record<KycDocumentType, string> = {
  kimlik: 'Kimlik Belgesi',
  diploma: 'Diploma',
  kurumsal_belge: 'Kurumsal Belge',
};

const STATUS_LABELS: Record<KycDocumentItem['status'], string> = {
  pending: 'İnceleme Kuyruğunda',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
};

const STATUS_VARIANTS: Record<KycDocumentItem['status'], BadgeVariant> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
};

export function KycModal({ visible, onClose }: KycModalProps) {
  const palette = useAuthColors();
  const colors = {
    textPrimary: palette.text,
    textSecondary: palette.muted,
    accentGold: palette.blue,
    danger: palette.danger,
  };
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [documents, setDocuments] = useState<KycDocumentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingType, setUploadingType] = useState<KycDocumentType | null>(
    null,
  );
  const [claimedFullName, setClaimedFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setUploadingType(null);
    setError(null);
    loadData();
  }, [visible]);

  function loadData() {
    setLoading(true);
    Promise.all([getMe(), listKycDocuments()])
      .then(([userProfile, docs]) => {
        setProfile(userProfile);
        setDocuments(docs);
      })
      .catch(err => setError(getApiErrorMessage(err, 'KYC durumu yüklenemedi')))
      .finally(() => setLoading(false));
  }

  function latestFor(
    documentType: KycDocumentType,
  ): KycDocumentItem | undefined {
    return documents.find(doc => doc.documentType === documentType);
  }

  async function handleUpload(documentType: KycDocumentType) {
    if (!claimedFullName.trim()) {
      setError('Belgedeki ad soyadı gir');
      return;
    }
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
    });
    const asset = result.assets?.[0];
    if (!asset?.uri) {
      return;
    }
    const contentType = asset.type === 'image/png' ? 'image/png' : 'image/jpeg';

    setSubmitting(true);
    setError(null);
    try {
      const { uploadUrl, storageKey } = await requestKycUploadUrl(
        documentType,
        contentType,
      );
      await uploadFileToPresignedUrl(uploadUrl, asset.uri, contentType);
      await confirmKycUpload({
        documentType,
        storageKey,
        contentType,
        claimedFullName: claimedFullName.trim(),
      });
      setUploadingType(null);
      loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Belge yüklenemedi'));
    } finally {
      setSubmitting(false);
    }
  }

  const isEmployer = profile
    ? (EMPLOYER_ROLES as readonly string[]).includes(profile.role)
    : false;
  const applicableTypes: KycDocumentType[] = isEmployer
    ? ['kimlik', 'kurumsal_belge']
    : ['kimlik', 'diploma'];
  const kimlikApproved = latestFor('kimlik')?.status === 'approved';

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      presentationStyle="fullScreen"
      animationType="slide"
    >
      <SafeAreaView
        style={[styles.page, { backgroundColor: palette.background }]}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Kimlik Doğrulama
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Geri"
              style={styles.closeButton}
              onPress={onClose}
            >
              <ArrowLeft size={21} color={palette.blue} />
              <Text style={[styles.closeText, { color: colors.accentGold }]}>
                Kapat
              </Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loaderStack}>
              <SkeletonRow avatarSize={0} />
              <SkeletonRow avatarSize={0} />
            </View>
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              <AuthHeading
                title="Uzmanlığın görünür olsun."
                subtitle="Doğrulanmış bir profil, güçlü bir mesleki bağın başlangıcı."
              />
              {error ? (
                <Text style={[styles.error, { color: colors.danger }]}>
                  {error}
                </Text>
              ) : null}

              <Text
                style={[
                  styles.introText,
                  {
                    color: colors.textSecondary,
                    backgroundColor: palette.tint,
                  },
                ]}
              >
                Profilini doğrulamak ve platformdaki tüm özelliklere erişmek
                için belgelerini yükle.
              </Text>

              {applicableTypes.map(documentType => {
                const latest = latestFor(documentType);
                const isDiplomaBlocked =
                  documentType === 'diploma' && !kimlikApproved;
                const isFormOpen = uploadingType === documentType;

                return (
                  <View
                    key={documentType}
                    style={[
                      styles.card,
                      {
                        borderColor: palette.border,
                        backgroundColor: palette.background,
                      },
                    ]}
                  >
                    <View
                      style={[styles.emblem, { backgroundColor: palette.tint }]}
                    >
                      {documentType === 'kimlik' ? (
                        <ShieldCheck size={24} color={palette.blue} />
                      ) : documentType === 'diploma' ? (
                        <GraduationCap size={24} color={palette.blue} />
                      ) : (
                        <Building2 size={24} color={palette.blue} />
                      )}
                    </View>
                    <View style={styles.cardHeader}>
                      <Text
                        style={[
                          styles.cardTitle,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {DOCUMENT_LABELS[documentType]}
                      </Text>
                      {latest ? (
                        <Badge
                          label={STATUS_LABELS[latest.status]}
                          variant={STATUS_VARIANTS[latest.status]}
                        />
                      ) : null}
                    </View>

                    {latest ? (
                      <DetailDisclosure
                        screenId={latest.status === 'rejected' ? 'A07R' : 'A07'}
                        title={
                          latest.status === 'rejected'
                            ? 'Yeni belge gerekli.'
                            : 'Belge durumu'
                        }
                        subtitle={DOCUMENT_LABELS[documentType]}
                        error={error}
                      >
                        <Badge
                          label={STATUS_LABELS[latest.status]}
                          variant={STATUS_VARIANTS[latest.status]}
                        />
                        <Text style={[styles.hint, { color: palette.text }]}>
                          Gönderim:{' '}
                          {new Date(latest.createdAt).toLocaleDateString(
                            'tr-TR',
                          )}
                        </Text>
                        {latest.status === 'rejected' ? (
                          <Text style={[styles.hint, { color: palette.muted }]}>
                            Belgenin tamamının görünür ve yazılarının okunaklı
                            olduğu yeni bir fotoğraf yükleyebilirsin.
                          </Text>
                        ) : null}
                      </DetailDisclosure>
                    ) : null}
                    {isDiplomaBlocked ? (
                      <Text
                        style={[styles.hint, { color: colors.textSecondary }]}
                      >
                        Diploma yüklemeden önce kimlik belgen onaylanmalı.
                      </Text>
                    ) : !isFormOpen ? (
                      <Button
                        label={latest ? 'Yeniden Yükle' : 'Belge Yükle'}
                        variant="secondary"
                        size="sm"
                        onPress={() => {
                          setError(null);
                          setUploadingType(documentType);
                        }}
                        style={styles.secondaryButton}
                      />
                    ) : (
                      <ModalShell
                        visible={isFormOpen}
                        onClose={() => setUploadingType(null)}
                      >
                        <ScrollView
                          testID="screen-A06"
                          keyboardShouldPersistTaps="handled"
                        >
                          <AuthHeading
                            title="Bir adım daha."
                            subtitle={DOCUMENT_LABELS[documentType]}
                          />
                          {error ? (
                            <Text style={{ color: palette.danger }}>
                              {error}
                            </Text>
                          ) : null}
                          <View style={styles.uploadForm}>
                            <Text
                              style={[styles.hint, { color: palette.muted }]}
                            >
                              Belgenin tamamı kadrajda, yazılar okunaklı olsun.
                              JPG veya PNG fotoğraf seçebilirsin.
                            </Text>
                            <Input
                              style={styles.field}
                              label="Belgedeki ad soyad"
                              placeholder="Ad soyad"
                              value={claimedFullName}
                              onChangeText={setClaimedFullName}
                            />
                            <Button
                              label="Fotoğraf Seç ve Yükle"
                              variant="gold"
                              fullWidth
                              loading={submitting}
                              onPress={() => handleUpload(documentType)}
                              style={styles.field}
                            />
                            <TouchableOpacity
                              onPress={() => setUploadingType(null)}
                              disabled={submitting}
                            >
                              <Text
                                style={[
                                  styles.cancelText,
                                  { color: colors.textSecondary },
                                ]}
                              >
                                Vazgeç
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </ScrollView>
                      </ModalShell>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 32 },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
  },
  emblem: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
  },
  closeText: {
    fontSize: 13.5,
    fontFamily: fontFamilies.semibold,
  },
  loaderStack: {
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  error: {
    marginBottom: spacing.sm,
  },
  introText: {
    ...typographyPresets.body,
    marginBottom: spacing.lg,
    padding: 16,
    borderRadius: 12,
    fontSize: 12,
    lineHeight: 21,
  },
  card: {
    padding: 18,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.sm,
  },
  cardTitle: {
    ...typographyPresets.h2,
  },
  hint: {
    ...typographyPresets.body,
  },
  secondaryButton: {
    alignSelf: 'flex-start',
  },
  uploadForm: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  field: {
    marginBottom: 0,
  },
  cancelText: {
    fontSize: 12,
    textAlign: 'center',
  },
});
