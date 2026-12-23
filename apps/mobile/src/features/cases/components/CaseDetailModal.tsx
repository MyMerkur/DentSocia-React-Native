import { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { PopPressable } from "../../../components/PopPressable";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowUp, Bookmark, ChevronLeft, Flag, Heart, MessageCircle } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { Avatar } from "../../../components/Avatar";
import { ImageViewerModal } from "../../../components/ImageViewerModal";
import { UserProfileModal } from "../../profiles/components/UserProfileModal";
import { ReportModal } from "../../../components/ReportModal";
import { BrandSpinner } from "../../../components/BrandSpinner";
import {
  addCaseComment,
  getCase,
  getCaseComments,
  setCaseLike,
  setCaseSave,
  type CaseComment,
  type CaseItem,
  type CaseStage,
} from "../../../services/caseApi";
import { relativeTime } from "../relativeTime";

interface CaseDetailModalProps {
  caseId: string | null;
  onClose: () => void;
  // Listeler (Akış, Profil, Kaydedilenler) beğeni/kaydet/yorum değişimini buradan senkronlar.
  onChanged?: (item: CaseItem) => void;
}

const STAGE_LABEL: Record<CaseStage, string> = { before: "Öncesi", during: "Ara aşama", after: "Sonrası" };
const SCREEN_WIDTH = Dimensions.get("window").width;
const IMAGE_HEIGHT = 300;

// Figma H13 · Vaka detayı — tam genişlik görsel galerisi ("2 / 6 · Sonrası"), beğeni/yorum/kaydet,
// yazar, başlık, etiketler, açıklama ve yorumlar + yorum çubuğu.
export function CaseDetailModal({ caseId, onClose, onChanged }: CaseDetailModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<CaseItem | null>(null);
  const [comments, setComments] = useState<CaseComment[]>([]);
  const [imageIndex, setImageIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);

  const update = useCallback(
    (next: CaseItem) => {
      setItem(next);
      onChanged?.(next);
    },
    [onChanged],
  );

  useEffect(() => {
    if (!caseId) {
      setItem(null);
      setComments([]);
      setImageIndex(0);
      setDraft("");
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    Promise.all([getCase(caseId), getCaseComments(caseId)])
      .then(([loaded, page]) => {
        setItem(loaded);
        setComments(page.comments);
      })
      .catch((err) => setError(getApiErrorMessage(err, "Vaka yüklenemedi")))
      .finally(() => setLoading(false));
  }, [caseId]);

  async function toggleLike() {
    if (!item) return;
    const next = !item.likedByMe;
    // İyimser güncelleme; hata olursa geri al.
    setItem({ ...item, likedByMe: next, likeCount: item.likeCount + (next ? 1 : -1) });
    try {
      update(await setCaseLike(item.id, next));
    } catch {
      setItem(item);
    }
  }

  async function toggleSave() {
    if (!item) return;
    const next = !item.savedByMe;
    setItem({ ...item, savedByMe: next });
    try {
      update(await setCaseSave(item.id, next));
    } catch {
      setItem(item);
    }
  }

  async function sendComment() {
    const body = draft.trim();
    if (!item || !body || sending) return;
    setSending(true);
    setError(null);
    try {
      const created = await addCaseComment(item.id, body);
      setComments((current) => [created, ...current]);
      setDraft("");
      update({ ...item, commentCount: item.commentCount + 1 });
    } catch (err) {
      setError(getApiErrorMessage(err, "Yorum gönderilemedi"));
    } finally {
      setSending(false);
    }
  }

  const images = item?.images ?? [];
  const currentStage = images[imageIndex]?.stage;

  return (
    <SwipeBackModal visible={caseId !== null} animationType="slide" onClose={onClose}>
      <KeyboardAvoidingView style={[styles.container, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {loading || !item ? (
          <View style={[styles.centered, { paddingTop: insets.top }]}>
            {loading ? <BrandSpinner /> : <Text style={{ color: colors.danger }}>{error ?? "Vaka bulunamadı"}</Text>}
            <Pressable onPress={onClose} style={[styles.backFloating, { top: insets.top + 8, backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Geri">
              <ChevronLeft size={20} color={colors.textPrimary} />
            </Pressable>
          </View>
        ) : (
          <>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              <View style={styles.gallery}>
                <FlatList
                  data={images}
                  keyExtractor={(image, index) => `${image.stage}-${index}`}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(event) => setImageIndex(Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH))}
                  renderItem={({ item: image, index }) => (
                    <Pressable onPress={() => setViewerIndex(index)} accessibilityRole="imagebutton" accessibilityLabel="Görseli tam ekran aç">
                      <Image source={{ uri: image.url }} style={styles.image} />
                    </Pressable>
                  )}
                />
                <Pressable
                  onPress={onClose}
                  style={[styles.backFloating, { top: insets.top + 8, backgroundColor: "rgba(0,0,0,0.45)" }]}
                  accessibilityRole="button"
                  accessibilityLabel="Geri"
                >
                  <ChevronLeft size={20} color="#FFFFFF" />
                </Pressable>
                <Pressable
                  onPress={() => setReportVisible(true)}
                  style={[styles.backFloating, styles.flagFloating, { top: insets.top + 8, backgroundColor: "rgba(0,0,0,0.45)" }]}
                  accessibilityRole="button"
                  accessibilityLabel="Vakayı bildir"
                >
                  <Flag size={16} color="#FFFFFF" />
                </Pressable>
                {images.length > 0 ? (
                  <Text style={styles.counter}>
                    {imageIndex + 1} / {images.length}
                    {currentStage ? ` · ${STAGE_LABEL[currentStage]}` : ""}
                  </Text>
                ) : null}
              </View>

              <View style={styles.actions}>
                <PopPressable onPress={toggleLike} style={styles.action} accessibilityRole="button" accessibilityLabel="Beğen">
                  <Heart size={22} color={item.likedByMe ? colors.danger : colors.textPrimary} fill={item.likedByMe ? colors.danger : "transparent"} />
                  <Text style={[styles.actionText, { color: colors.textPrimary }]}>{item.likeCount}</Text>
                </PopPressable>
                <View style={styles.action}>
                  <MessageCircle size={22} color={colors.textPrimary} />
                  <Text style={[styles.actionText, { color: colors.textPrimary }]}>{item.commentCount}</Text>
                </View>
                <View style={styles.spacer} />
                <PopPressable onPress={toggleSave} accessibilityRole="button" accessibilityLabel="Kaydet">
                  <Bookmark size={22} color={colors.textPrimary} fill={item.savedByMe ? colors.textPrimary : "transparent"} />
                </PopPressable>
              </View>

              <Pressable style={styles.authorRow} onPress={() => setProfileUserId(item.author.id)} accessibilityRole="button" accessibilityLabel={`${item.author.displayName} profili`}>
                <Avatar name={item.author.displayName} imageUrl={item.author.avatarUrl} size="sm" />
                <View>
                  <Text style={[styles.authorName, { color: colors.textPrimary }]}>{item.author.displayName}</Text>
                  <Text style={[styles.authorMeta, { color: colors.textSecondary }]}>{relativeTime(item.createdAt)}</Text>
                </View>
              </Pressable>

              <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
              {item.description ? <Text style={[styles.description, { color: colors.textSecondary }]}>{item.description}</Text> : null}
              {item.specialties.length > 0 ? (
                <View style={styles.tagRow}>
                  {item.specialties.map((tag) => (
                    <View key={tag} style={[styles.tag, { backgroundColor: colors.surface }]}>
                      <Text style={[styles.tagText, { color: colors.textSecondary }]}>{tag}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Yorumlar · {item.commentCount}</Text>
              {comments.length === 0 ? (
                <Text style={[styles.empty, { color: colors.textSecondary }]}>İlk yorumu sen yaz.</Text>
              ) : (
                comments.map((comment) => (
                  <View key={comment.id} style={styles.comment}>
                    <Pressable onPress={() => setProfileUserId(comment.author.id)} accessibilityRole="button" accessibilityLabel={`${comment.author.displayName} profili`}>
                      <Avatar name={comment.author.displayName} imageUrl={comment.author.avatarUrl} size="sm" />
                    </Pressable>
                    <View style={styles.commentBody}>
                      <Text style={[styles.commentMeta, { color: colors.textSecondary }]}>
                        <Text style={[styles.commentAuthor, { color: colors.textPrimary }]} onPress={() => setProfileUserId(comment.author.id)}>
                          {comment.author.displayName}
                        </Text>
                        {` · ${relativeTime(comment.createdAt)}`}
                      </Text>
                      <Text style={[styles.commentText, { color: colors.textPrimary }]}>{comment.body}</Text>
                    </View>
                  </View>
                ))
              )}
              {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
            </ScrollView>

            <View style={[styles.composer, { paddingBottom: insets.bottom + spacing.sm, borderTopColor: colors.border, backgroundColor: colors.background }]}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Yorum yaz"
                placeholderTextColor={colors.textTertiary}
                maxLength={500}
                style={[styles.input, { backgroundColor: colors.surface, color: colors.textPrimary, borderColor: colors.border }]}
              />
              <Pressable
                onPress={sendComment}
                disabled={sending || !draft.trim()}
                style={[styles.send, { backgroundColor: colors.accentBlue, opacity: sending || !draft.trim() ? 0.45 : 1 }]}
                accessibilityRole="button"
                accessibilityLabel="Yorumu gönder"
              >
                <ArrowUp size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
      <ImageViewerModal visible={viewerIndex !== null} images={images.map((image) => image.url)} startIndex={viewerIndex ?? 0} onClose={() => setViewerIndex(null)} />
      <UserProfileModal visible={profileUserId !== null} userId={profileUserId} onClose={() => setProfileUserId(null)} />
      {item ? <ReportModal visible={reportVisible} onClose={() => setReportVisible(false)} targetType="case" targetId={item.id} /> : null}
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { paddingBottom: spacing.lg },
  gallery: { height: IMAGE_HEIGHT, backgroundColor: "#000" },
  image: { width: SCREEN_WIDTH, height: IMAGE_HEIGHT },
  backFloating: { position: "absolute", left: spacing.md, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  flagFloating: { left: undefined, right: spacing.md },
  counter: {
    position: "absolute",
    alignSelf: "center",
    bottom: 12,
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: "hidden",
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 18, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  action: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontSize: 14, fontWeight: "600" },
  spacer: { flex: 1 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.md, marginTop: spacing.md },
  authorName: { fontSize: 13, fontWeight: "700" },
  authorMeta: { fontSize: 11, marginTop: 1 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "800", paddingHorizontal: spacing.md, marginTop: spacing.md },
  description: { fontSize: 14, lineHeight: 20, paddingHorizontal: spacing.md, marginTop: 6 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: spacing.md, marginTop: spacing.sm },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  tagText: { fontSize: 11, fontWeight: "600" },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: spacing.md, marginTop: spacing.md },
  sectionTitle: { fontSize: 14, fontWeight: "800", paddingHorizontal: spacing.md, marginTop: spacing.md, marginBottom: spacing.sm },
  empty: { fontSize: 13, paddingHorizontal: spacing.md },
  comment: { flexDirection: "row", gap: 10, paddingHorizontal: spacing.md, paddingVertical: 8 },
  commentBody: { flex: 1 },
  commentMeta: { fontSize: 11 },
  commentAuthor: { fontWeight: "700" },
  commentText: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  error: { fontSize: 12, paddingHorizontal: spacing.md, marginTop: spacing.sm },
  composer: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, height: 40, borderRadius: 20, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  send: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});
