import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ImageOff } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";
import { getFeed, type CaseItem } from "../../../services/caseApi";
import { CaseDetailModal } from "../../cases/components/CaseDetailModal";
import { relativeTime } from "../../cases/relativeTime";

interface PostsTabProps {
  userId: string;
}

// Figma H14 · Profil · Paylaşımlar — kullanıcının yayınlanmış vakaları (önce/sonra görseli,
// başlık, "Vaka · 2 gün önce · 18 beğeni · 4 yorum"). Yazı paylaşımı henüz yok.
export function PostsTab({ userId }: PostsTabProps) {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getFeed(undefined, userId)
      .then((page) => setCases(page.cases))
      .catch((err) => {
        // Doğrulanmamış hesap vaka listesini göremez (403) — henüz paylaşımı yok gibi göster.
        if (!(isAxiosError(err) && err.response?.status === 403)) setError(getApiErrorMessage(err, "Paylaşımlar yüklenemedi"));
      })
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  function syncCase(next: CaseItem) {
    setCases((current) => current.map((item) => (item.id === next.id ? { ...item, ...next } : item)));
  }

  if (loading) {
    return (
      <View style={styles.content}>
        <Skeleton height={200} radius={16} />
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabInset }]}>
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        {!error && cases.length === 0 ? (
          <EmptyState icon={ImageOff} title="Henüz paylaşımın yok" description="İlk vakanı paylaştığında burada görünür." />
        ) : null}
        {cases.map((item) => {
          const before = item.images.find((image) => image.stage === "before");
          const after = item.images.find((image) => image.stage === "after");
          const single = item.images[0];
          return (
            <Pressable key={item.id} onPress={() => setDetailId(item.id)} style={styles.card} accessibilityRole="button" accessibilityLabel={item.title}>
              {before && after ? (
                <View style={styles.pair}>
                  <Image source={{ uri: before.url }} style={styles.half} />
                  <Image source={{ uri: after.url }} style={styles.half} />
                </View>
              ) : single ? (
                <Image source={{ uri: single.url }} style={[styles.single, { backgroundColor: colors.surfaceElevated }]} />
              ) : null}
              <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                Vaka · {relativeTime(item.createdAt)} · {item.likeCount} beğeni · {item.commentCount} yorum
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <CaseDetailModal caseId={detailId} onClose={() => setDetailId(null)} onChanged={syncCase} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  error: { marginTop: spacing.md, textAlign: "center" },
  card: { marginBottom: spacing.md },
  pair: { flexDirection: "row", height: 180, borderRadius: 16, overflow: "hidden", gap: 2 },
  half: { flex: 1, height: "100%" },
  single: { width: "100%", height: 180, borderRadius: 16 },
  title: { fontSize: 15, fontWeight: "700", marginTop: spacing.sm },
  meta: { fontSize: 12, marginTop: 3 },
});
