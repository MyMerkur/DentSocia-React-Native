import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isAxiosError } from "axios";
import { BadgeCheck, ChevronLeft, Flag } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Avatar } from "../../../components/Avatar";
import { Input } from "../../../components/Input";
import { Button } from "../../../components/Button";
import { Skeleton } from "../../../components/Skeleton";
import { TopWash } from "../../../components/TopWash";
import { ReportModal } from "../../../components/ReportModal";
import { getPublicProfile, type PublicProfile } from "../../../services/publicProfileApi";
import { requestReference, writeReference } from "../../../services/referenceApi";
import { getFeed, type CaseItem } from "../../../services/caseApi";
import { inviteToInterview, updateApplicationStatus, type ApplicationStatus } from "../../../services/jobApi";
import { useAuthStore } from "../../../store/useAuthStore";
import { InboxModal } from "../../inbox/components/InboxModal";
import { CaseDetailModal } from "../../cases/components/CaseDetailModal";
import { relativeTime } from "../../cases/relativeTime";

export interface ProfileApplicationContext {
  id: string;
  message: string;
  createdAt: string;
  status: ApplicationStatus;
}

interface UserProfileModalProps {
  visible: boolean;
  userId: string | null;
  onClose: () => void;
  // Klinik başvuru listesinden açıldığında (Figma K7): başvuru notu ve kabul/ret butonları görünür.
  application?: ProfileApplicationContext | null;
  onDecided?: (applicationId: string, status: "accepted" | "rejected") => void;
}

// Figma K7 · Aday profili — avatar + ad + rozet, başvuru notu, vakalar (önce/sonra), deneyim, referanslar.
export function UserProfileModal({ visible, userId, onClose, application, onDecided }: UserProfileModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [messageVisible, setMessageVisible] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [writeFormVisible, setWriteFormVisible] = useState(false);
  const [relationship, setRelationship] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [invited, setInvited] = useState(false);
  const [decided, setDecided] = useState<ApplicationStatus | null>(null);

  useEffect(() => {
    if (!visible || !userId) return;
    setLoading(true);
    setError(null);
    setProfile(null);
    setCases([]);
    setWriteFormVisible(false);
    setFeedback(null);
    setDecided(null);
    setInvited(false);
    getPublicProfile(userId)
      .then(setProfile)
      .catch((err) => setError(getApiErrorMessage(err, "Profil yüklenemedi")))
      .finally(() => setLoading(false));
    // Vakalar yalnızca doğrulanmış görüntüleyene açık; 403 → vaka bölümü boş kalır.
    getFeed(undefined, userId)
      .then((page) => setCases(page.cases))
      .catch((err) => {
        if (!(isAxiosError(err) && err.response?.status === 403)) setCases([]);
      });
  }, [visible, userId]);

  async function handleRequestReference() {
    if (!userId) return;
    setSubmitting(true);
    setError(null);
    try {
      await requestReference(userId);
      setFeedback("Referans isteği gönderildi");
    } catch (err) {
      setError(getApiErrorMessage(err, "Referans isteği gönderilemedi"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWriteReference() {
    if (!userId || !body.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await writeReference(userId, body.trim(), relationship.trim() || undefined);
      setFeedback("Referans yazıldı");
      setWriteFormVisible(false);
      setRelationship("");
      setBody("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Referans yazılamadı"));
    } finally {
      setSubmitting(false);
    }
  }

  async function invite() {
    if (!application) return;
    setSubmitting(true);
    setError(null);
    try {
      await inviteToInterview(application.id, "");
      setInvited(true);
      setFeedback("Görüşme daveti gönderildi");
    } catch (err) {
      setError(getApiErrorMessage(err, "Davet gönderilemedi"));
    } finally {
      setSubmitting(false);
    }
  }

  async function decide(status: "accepted" | "rejected") {
    if (!application) return;
    setSubmitting(true);
    setError(null);
    try {
      await updateApplicationStatus(application.id, status);
      setDecided(status);
      onDecided?.(application.id, status);
    } catch (err) {
      setError(getApiErrorMessage(err, "İşlem yapılamadı"));
    } finally {
      setSubmitting(false);
    }
  }

  const isSelf = profile?.id === currentUserId;
  const subtitle = profile
    ? [profile.title, profile.city, profile.experienceYears != null ? `${profile.experienceYears} yıl` : ""].filter(Boolean).join(" · ")
    : "";
  const status = decided ?? application?.status ?? null;
  const topTags = profile ? profile.specialties.slice(0, 4) : [];
  const withBeforeAfter = cases.slice(0, 1).map((item) => ({
    item,
    before: item.images.find((image) => image.stage === "before"),
    after: item.images.find((image) => image.stage === "after"),
  }))[0];

  return (
    <>
      <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <TopWash height={280} opacity={0.28} />
          <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + 120 }]}>
            <View style={styles.topRow}>
              <Pressable onPress={onClose} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Geri">
                <ChevronLeft size={20} color={colors.textPrimary} />
              </Pressable>
              {!isSelf && profile ? (
                <Pressable onPress={() => setReportVisible(true)} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Şikâyet et">
                  <Flag size={16} color={colors.textPrimary} />
                </Pressable>
              ) : null}
            </View>

            {loading ? <Skeleton height={90} radius={16} /> : null}
            {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
            {feedback ? <Text style={[styles.feedback, { color: colors.success }]}>{feedback}</Text> : null}

            {profile ? (
              <>
                <View style={styles.hero}>
                  <Avatar name={profile.displayName} imageUrl={profile.avatarUrl} size="lg" />
                  <View style={styles.flex}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>{profile.displayName}</Text>
                      {profile.kycVerified ? <BadgeCheck size={18} color={colors.accentBlue} /> : null}
                    </View>
                    {subtitle ? <Text style={[styles.sub, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
                  </View>
                </View>

                {application?.message ? (
                  <View style={[styles.quote, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.quoteText, { color: colors.textPrimary }]}>“{application.message}”</Text>
                    <Text style={[styles.sub, { color: colors.textSecondary }]}>Başvuru notu · {relativeTime(application.createdAt)}</Text>
                  </View>
                ) : null}
                {application && status !== "rejected" && !invited ? (
                  <Pressable onPress={invite} disabled={submitting} accessibilityRole="button" style={styles.inviteLink}>
                    <Text style={[styles.link, { color: colors.accentBlue }]}>Görüşmeye davet et</Text>
                  </Pressable>
                ) : null}
                {profile.bio ? <Text style={[styles.bio, { color: colors.textSecondary }]}>{profile.bio}</Text> : null}

                {cases.length > 0 && withBeforeAfter ? (
                  <>
                    <View style={styles.sectionHeader}>
                      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Vakaları</Text>
                      <Text style={[styles.link, { color: colors.accentBlue }]}>{cases.length} vaka</Text>
                    </View>
                    <Pressable onPress={() => setDetailId(withBeforeAfter.item.id)} accessibilityRole="button">
                      {withBeforeAfter.before && withBeforeAfter.after ? (
                        <View style={styles.pair}>
                          <Image source={{ uri: withBeforeAfter.before.url }} style={styles.half} />
                          <Image source={{ uri: withBeforeAfter.after.url }} style={styles.half} />
                        </View>
                      ) : withBeforeAfter.item.images[0] ? (
                        <Image source={{ uri: withBeforeAfter.item.images[0].url }} style={styles.single} />
                      ) : null}
                      <Text style={[styles.caseTitle, { color: colors.textPrimary }]}>{withBeforeAfter.item.title}</Text>
                    </Pressable>
                    {cases.length > 1 ? (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
                        {cases.slice(1).map((item) =>
                          item.images[0] ? (
                            <Pressable key={item.id} onPress={() => setDetailId(item.id)} accessibilityRole="button">
                              <Image source={{ uri: item.images[0].url }} style={styles.thumb} />
                            </Pressable>
                          ) : null,
                        )}
                      </ScrollView>
                    ) : null}
                  </>
                ) : null}

                {topTags.length > 0 ? (
                  <View style={styles.tagRow}>
                    {topTags.map((tag) => (
                      <View key={tag} style={[styles.tag, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.tagText, { color: colors.textPrimary }]}>#{tag}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {profile.experience.length > 0 ? (
                  <View style={[styles.card, { backgroundColor: colors.surface }]}>
                    {profile.experience.map((entry, index) => (
                      <View key={`${entry.title}-${index}`} style={styles.expRow}>
                        <View style={[styles.expDot, { backgroundColor: colors.accentBlue }]} />
                        <View style={styles.flex}>
                          <Text style={[styles.expTitle, { color: colors.textPrimary }]}>{entry.workplace}</Text>
                          <Text style={[styles.sub, { color: colors.textSecondary }]}>
                            {entry.title} · {entry.startYear} – {entry.endYear ?? "bugün"}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                ) : null}

                <Text style={[styles.sectionTitle, styles.refTitle, { color: colors.textPrimary }]}>Referanslar ({profile.references.length})</Text>
                {profile.references.length === 0 ? (
                  <Text style={[styles.sub, { color: colors.textSecondary }]}>Henüz referans yok</Text>
                ) : (
                  profile.references.map((reference) => (
                    <View key={reference.id} style={[styles.reference, { borderTopColor: colors.border }]}>
                      <Text style={[styles.expTitle, { color: colors.textPrimary }]}>{reference.counterpart.displayName}</Text>
                      {reference.relationship ? <Text style={[styles.sub, { color: colors.textSecondary }]}>{reference.relationship}</Text> : null}
                      <Text style={[styles.bio, { color: colors.textSecondary }]}>{reference.body}</Text>
                    </View>
                  ))
                )}

                {!isSelf ? (
                  <View style={styles.refActions}>
                    <Pressable onPress={handleRequestReference} disabled={submitting} accessibilityRole="button">
                      <Text style={[styles.link, { color: colors.accentBlue }]}>Referans iste</Text>
                    </Pressable>
                    <Pressable onPress={() => setWriteFormVisible((current) => !current)} accessibilityRole="button">
                      <Text style={[styles.link, { color: colors.accentBlue }]}>Referans yaz</Text>
                    </Pressable>
                  </View>
                ) : null}
                {writeFormVisible ? (
                  <View style={styles.writeForm}>
                    <Input placeholder="İlişkiniz (örn. Birlikte çalıştık)" value={relationship} onChangeText={setRelationship} />
                    <Input placeholder="Referans metni" value={body} onChangeText={setBody} multiline style={styles.multiline} />
                    <Button label="Gönder" onPress={handleWriteReference} loading={submitting} size="sm" />
                  </View>
                ) : null}
              </>
            ) : null}
          </ScrollView>

          {profile && !isSelf ? (
            <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm, backgroundColor: colors.background, borderTopColor: colors.border }]}>
              <Pressable onPress={() => setMessageVisible(true)} style={[styles.secondary, { backgroundColor: colors.surface }]} accessibilityRole="button">
                <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>Mesaj</Text>
              </Pressable>
              {application && status === "pending" ? (
                <>
                  <Pressable disabled={submitting} onPress={() => decide("rejected")} style={[styles.secondary, { backgroundColor: colors.surface }]} accessibilityRole="button">
                    <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>Reddet</Text>
                  </Pressable>
                  <Pressable disabled={submitting} onPress={() => decide("accepted")} style={[styles.primary, { backgroundColor: colors.accentBlue }]} accessibilityRole="button">
                    <Text style={[styles.primaryText, { color: colors.textOnAccent }]}>Kabul et</Text>
                  </Pressable>
                </>
              ) : application ? (
                <Text style={[styles.statusText, { color: status === "accepted" ? colors.success : colors.textSecondary }]}>
                  {status === "accepted" ? "Kabul edildi" : "Reddedildi"}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
        <CaseDetailModal caseId={detailId} onClose={() => setDetailId(null)} />
        <InboxModal visible={messageVisible} onClose={() => setMessageVisible(false)} startTarget={userId ? { userId } : null} />
        {userId ? <ReportModal visible={reportVisible} onClose={() => setReportVisible(false)} targetType="user" targetId={userId} /> : null}
      </SwipeBackModal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.md },
  topRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.sm },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  error: { marginVertical: spacing.sm },
  feedback: { marginVertical: spacing.sm },
  hero: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: spacing.sm },
  flex: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: 24, fontWeight: "800", flexShrink: 1 },
  sub: { fontSize: 12, marginTop: 2 },
  quote: { borderRadius: 16, padding: 14, marginTop: spacing.md },
  quoteText: { fontSize: 15, fontWeight: "600", lineHeight: 21 },
  inviteLink: { marginTop: spacing.sm },
  bio: { fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 20, fontWeight: "800" },
  refTitle: { marginTop: spacing.lg, marginBottom: spacing.sm, fontSize: 16 },
  link: { fontSize: 13, fontWeight: "700" },
  pair: { flexDirection: "row", height: 190, borderRadius: 16, overflow: "hidden", gap: 2 },
  half: { flex: 1, height: "100%" },
  single: { width: "100%", height: 190, borderRadius: 16 },
  caseTitle: { fontSize: 14, fontWeight: "700", marginTop: spacing.sm },
  thumbRow: { gap: 8, marginTop: spacing.sm },
  thumb: { width: 80, height: 80, borderRadius: 12 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: spacing.md },
  tag: { paddingHorizontal: 12, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  tagText: { fontSize: 12, fontWeight: "700" },
  card: { borderRadius: 16, padding: 14, marginTop: spacing.md, gap: 10 },
  expRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  expDot: { width: 8, height: 8, borderRadius: 4 },
  expTitle: { fontSize: 14, fontWeight: "700" },
  reference: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.sm },
  refActions: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.md },
  writeForm: { gap: spacing.sm, marginTop: spacing.sm },
  multiline: { minHeight: 70, textAlignVertical: "top" },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", gap: 8, paddingHorizontal: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  secondary: { flex: 1, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontSize: 14, fontWeight: "700" },
  primary: { flex: 1.4, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  statusText: { flex: 2, textAlign: "center", fontSize: 14, fontWeight: "700", alignSelf: "center" },
});
