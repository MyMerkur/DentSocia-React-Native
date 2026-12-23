import { useCallback, useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, Plus, Trash2 } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { useAuthStore } from "../../../store/useAuthStore";
import { Skeleton } from "../../../components/Skeleton";
import { deleteCase, getFeed, getMyDrafts, type CaseItem } from "../../../services/caseApi";

interface DraftsModalProps {
  visible: boolean;
  onClose: () => void;
  onResume: (draft: CaseItem) => void;
  onNew: () => void;
}

// Etiket başına hedef vaka sayısı (Figma "7 / 10 vaka" gibi ilerleme çubukları).
const TAG_TARGET = 5;

function missingParts(draft: CaseItem): string {
  const missing: string[] = [];
  if (draft.title.trim().length < 3) missing.push("başlık");
  if (draft.images.length < 1) missing.push("fotoğraf");
  if (!draft.description.trim()) missing.push("açıklama");
  return missing.length > 0 ? `Eksik: ${missing.join(", ")}` : "Yayına hazır";
}

// Figma H10b · Taslak vakalar ve ilerleme — taslak listesi ("Tamamla"), etiket ilerlemesi.
export function DraftsModal({ visible, onClose, onResume, onNew }: DraftsModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((state) => state.user?.id);
  const [drafts, setDrafts] = useState<CaseItem[]>([]);
  const [published, setPublished] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([getMyDrafts(), userId ? getFeed(undefined, userId).catch(() => ({ cases: [] as CaseItem[] })) : Promise.resolve({ cases: [] as CaseItem[] })])
      .then(([draftPage, mine]) => {
        setDrafts(draftPage.cases);
        setPublished(mine.cases);
      })
      .catch((err) => setError(getApiErrorMessage(err, "Taslaklar yüklenemedi")))
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  function confirmDelete(draft: CaseItem) {
    Alert.alert("Taslak silinsin mi?", `"${draft.title || "Başlıksız taslak"}" kalıcı olarak silinecek.`, [
      { text: "Vazgeç", style: "cancel" },
      {
        text: "Sil",
        style: "destructive",
        onPress: () => {
          deleteCase(draft.id)
            .then(() => setDrafts((current) => current.filter((item) => item.id !== draft.id)))
            .catch((err) => setError(getApiErrorMessage(err, "Taslak silinemedi")));
        },
      },
    ]);
  }

  const tagCounts = new Map<string, number>();
  for (const item of published) {
    for (const tag of item.specialties) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }
  const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

  return (
    <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Geri">
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Taslaklar</Text>
          <Pressable onPress={onNew} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Yeni vaka">
            <Plus size={18} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}>
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

          <Text style={[styles.label, { color: colors.textSecondary }]}>TASLAKLAR · {drafts.length}</Text>
          {loading ? (
            <Skeleton height={120} radius={16} />
          ) : drafts.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.empty, { color: colors.textSecondary }]}>Taslak vakan yok. Yeni vakada "Taslak olarak kaydet"i kullanabilirsin.</Text>
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              {drafts.map((draft, index) => (
                <Pressable
                  key={draft.id}
                  onPress={() => onResume(draft)}
                  onLongPress={() => confirmDelete(draft)}
                  style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
                  accessibilityRole="button"
                >
                  {draft.images[0] ? (
                    <Image source={{ uri: draft.images[0].url }} style={[styles.thumb, { backgroundColor: colors.surfaceElevated }]} />
                  ) : (
                    <View style={[styles.thumb, { backgroundColor: colors.surfaceElevated }]} />
                  )}
                  <View style={styles.rowBody}>
                    <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                      {draft.title || "Başlıksız taslak"} · {draft.images.length} fotoğraf
                    </Text>
                    <Text style={[styles.rowMeta, { color: colors.textSecondary }]}>{missingParts(draft)}</Text>
                  </View>
                  <Text style={[styles.action, { color: colors.accentBlue }]}>Tamamla</Text>
                  <Pressable onPress={() => confirmDelete(draft)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Taslağı sil">
                    <Trash2 size={16} color={colors.textTertiary} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          )}

          {topTags.length > 0 ? (
            <>
              <Text style={[styles.label, styles.labelGap, { color: colors.textSecondary }]}>ETİKET İLERLEMESİ</Text>
              <View style={[styles.card, styles.progressCard, { backgroundColor: colors.surface }]}>
                {topTags.map(([tag, count]) => (
                  <View key={tag} style={styles.progressRow}>
                    <View style={styles.progressHead}>
                      <Text style={[styles.tagName, { color: colors.textPrimary }]}>#{tag}</Text>
                      <Text style={[styles.tagCount, { color: colors.textSecondary }]}>{Math.min(count, TAG_TARGET)} / {TAG_TARGET} vaka</Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: colors.borderStrong }]}>
                      <View style={[styles.fill, { backgroundColor: colors.accentBlue, width: `${Math.min(100, (count / TAG_TARGET) * 100)}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
      </View>
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  content: { paddingHorizontal: spacing.md },
  error: { marginTop: spacing.sm },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginTop: spacing.md, marginBottom: spacing.sm },
  labelGap: { marginTop: spacing.lg },
  card: { borderRadius: 16, paddingHorizontal: 14 },
  empty: { fontSize: 13, paddingVertical: 16, lineHeight: 19 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  thumb: { width: 40, height: 40, borderRadius: 10 },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 13, fontWeight: "700" },
  rowMeta: { fontSize: 11, marginTop: 2 },
  action: { fontSize: 12, fontWeight: "700" },
  progressCard: { paddingVertical: 8 },
  progressRow: { paddingVertical: 8 },
  progressHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  tagName: { fontSize: 13, fontWeight: "700" },
  tagCount: { fontSize: 12 },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
});
