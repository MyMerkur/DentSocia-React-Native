import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, Clock, Plus, ShieldCheck, X } from "lucide-react-native";
import { TopWash } from "../../../components/TopWash";
import { launchImageLibrary } from "react-native-image-picker";
import { getApiErrorMessage, uploadFileToPresignedUrl } from "@dentsocia/api-client";
import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Button } from "../../../components/Button";
import { Input } from "../../../components/Input";
import { SkeletonRow } from "../../../components/Skeleton";
import { getMe, type UserProfile } from "../../../services/profileApi";
import {
  requestKycUploadUrl,
  confirmKycUpload,
  listKycDocuments,
  type KycDocumentItem,
  type KycDocumentType,
} from "../../../services/kycApi";

interface KycModalProps {
  visible: boolean;
  onClose: () => void;
}


const DOCUMENT_LABELS: Record<KycDocumentType, string> = {
  kimlik: "Kimlik Belgesi",
  diploma: "Diploma",
  kurumsal_belge: "Kurumsal Belge",
};

export function KycModal({ visible, onClose }: KycModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [documents, setDocuments] = useState<KycDocumentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingType, setUploadingType] = useState<KycDocumentType | null>(null);
  const [claimedFullName, setClaimedFullName] = useState("");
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
      .catch((err) => setError(getApiErrorMessage(err, "KYC durumu yüklenemedi")))
      .finally(() => setLoading(false));
  }

  function latestFor(documentType: KycDocumentType): KycDocumentItem | undefined {
    return documents.find((doc) => doc.documentType === documentType);
  }

  async function handleUpload(documentType: KycDocumentType) {
    if (!claimedFullName.trim()) {
      setError("Belgedeki ad soyadı gir");
      return;
    }
    const result = await launchImageLibrary({ mediaType: "photo", quality: 0.8 });
    const asset = result.assets?.[0];
    if (!asset?.uri) {
      return;
    }
    const contentType = asset.type === "image/png" ? "image/png" : "image/jpeg";

    setSubmitting(true);
    setError(null);
    try {
      const { uploadUrl, storageKey } = await requestKycUploadUrl(documentType, contentType);
      await uploadFileToPresignedUrl(uploadUrl, asset.uri, contentType);
      await confirmKycUpload({ documentType, storageKey, contentType, claimedFullName: claimedFullName.trim() });
      setUploadingType(null);
      loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Belge yüklenemedi"));
    } finally {
      setSubmitting(false);
    }
  }

  const isEmployer = profile ? (EMPLOYER_ROLES as readonly string[]).includes(profile.role) : false;
  const applicableTypes: KycDocumentType[] = isEmployer ? ["kimlik", "kurumsal_belge"] : ["kimlik", "diploma"];
  const kimlikApproved = latestFor("kimlik")?.status === "approved";

  const allApproved = applicableTypes.every((type) => latestFor(type)?.status === "approved");

  return (
    <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <TopWash height={420} opacity={0.3} />
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xl }]} keyboardShouldPersistTaps="handled">
          <View style={styles.closeRow}>
            <Pressable onPress={onClose} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Kapat">
              <X size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.hero}>
            <View style={[styles.shield, { backgroundColor: colors.surface }]}>
              <ShieldCheck size={28} color={colors.accentBlue} />
            </View>
            <Text style={[styles.heading, { color: colors.textPrimary }]}>{allApproved ? "Doğrulandın." : "Neredeyse hazırsın."}</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              {isEmployer
                ? "Kurumsal belgen onaylanınca ilan verebilir ve adaylarla yazışabilirsin."
                : "Diploman onaylanınca vakaları görebilir ve ilanlara başvurabilirsin."}
            </Text>
          </View>

          {loading ? (
            <View style={styles.loaderStack}>
              <SkeletonRow avatarSize={0} />
              <SkeletonRow avatarSize={0} />
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
              {applicableTypes.map((documentType, index) => {
                const latest = latestFor(documentType);
                const blocked = documentType !== "kimlik" && !kimlikApproved;
                const isFormOpen = uploadingType === documentType;
                const status = latest?.status;
                const Icon = status === "approved" ? Check : status === "pending" ? Clock : Plus;
                const sub =
                  status === "approved"
                    ? `Onaylandı · ${new Date(latest!.createdAt).toLocaleDateString("tr-TR")}`
                    : status === "pending"
                      ? "İncelemede · genelde 1 iş günü"
                      : status === "rejected"
                        ? "Reddedildi · yeniden yükleyebilirsin"
                        : blocked
                          ? "Önce kimlik belgen onaylanmalı"
                          : "Henüz yüklenmedi";
                return (
                  <View key={documentType} style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
                    <View style={styles.rowTop}>
                      <View style={[styles.stepIcon, { backgroundColor: status === "approved" ? colors.iceBg : colors.surfaceElevated }]}>
                        <Icon size={16} color={status === "approved" ? colors.success : colors.textSecondary} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{DOCUMENT_LABELS[documentType]}</Text>
                        <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{sub}</Text>
                      </View>
                      {status !== "approved" && status !== "pending" && !blocked && !isFormOpen ? (
                        <TouchableOpacity
                          onPress={() => {
                            setError(null);
                            setUploadingType(documentType);
                          }}
                          style={[styles.pill, { backgroundColor: colors.iceBg }]}
                        >
                          <Text style={[styles.pillText, { color: colors.accentBlue }]}>Yükle</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {isFormOpen ? (
                      <View style={styles.uploadForm}>
                        <Input placeholder="Belgedeki ad soyad" value={claimedFullName} onChangeText={setClaimedFullName} />
                        <Button label="Fotoğraf Seç ve Yükle" fullWidth loading={submitting} onPress={() => handleUpload(documentType)} />
                        <TouchableOpacity onPress={() => setUploadingType(null)} disabled={submitting}>
                          <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Vazgeç</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.md },
  closeRow: { flexDirection: "row", justifyContent: "flex-end" },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  hero: { alignItems: "center", marginTop: spacing.md, marginBottom: spacing.lg },
  shield: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  heading: { fontSize: 32, fontWeight: "800", textAlign: "center" },
  sub: { fontSize: 14, lineHeight: 20, textAlign: "center", marginTop: spacing.sm, paddingHorizontal: spacing.md },
  loaderStack: { gap: spacing.sm, marginVertical: spacing.md },
  card: { borderRadius: 18, paddingHorizontal: 14 },
  error: { paddingTop: spacing.sm },
  row: { paddingVertical: 14 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: "700" },
  rowSub: { fontSize: 12, marginTop: 2 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  pillText: { fontSize: 12, fontWeight: "700" },
  uploadForm: { marginTop: spacing.sm, gap: spacing.sm },
  cancelText: { fontSize: 12, textAlign: "center" },
});
