import { useCallback, useEffect, useState } from "react";
import { Dimensions, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bookmark, ChevronLeft } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";
import { getSavedCases, type CaseItem } from "../../../services/caseApi";
import { CaseDetailModal } from "./CaseDetailModal";

interface SavedCasesModalProps {
  visible: boolean;
  onClose: () => void;
}

const GAP = 8;
const TILE = (Dimensions.get("window").width - spacing.md * 2 - GAP) / 2;

// Figma H13b · Kaydedilenler — "Vakalar · N" çipi, 2 sütunlu görsel ızgara. Yazılar/İlanlar
// kaydı henüz yok (yalnızca vaka kaydedilebiliyor), bu yüzden o çipler gösterilmiyor.
export function SavedCasesModal({ visible, onClose }: SavedCasesModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getSavedCases()
      .then((page) => {
        setCases(page.cases);
        setTotal(page.total);
      })
      .catch((err) => setError(getApiErrorMessage(err, "Kaydedilenler yüklenemedi")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  // Detayda kayıt kaldırılırsa ızgaradan da düşsün.
  function handleChanged(next: CaseItem) {
    if (!next.savedByMe) {
      setCases((current) => current.filter((item) => item.id !== next.id));
      setTotal((current) => Math.max(0, current - 1));
    }
  }

  return (
    <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={[styles.round, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel="Geri">
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Kaydedilenler</Text>
          <View style={styles.round} />
        </View>

        <View style={styles.chipRow}>
          <View style={[styles.chip, { backgroundColor: colors.textPrimary }]}>
            <Text style={[styles.chipText, { color: colors.background }]}>Vakalar · {total}</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.grid}>
            <Skeleton width={TILE} height={TILE * 1.2} radius={14} />
            <Skeleton width={TILE} height={TILE * 1.2} radius={14} />
          </View>
        ) : (
          <FlatList
            data={cases}
            numColumns={2}
            keyExtractor={(item) => item.id}
            columnWrapperStyle={styles.column}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.lg }]}
            ListEmptyComponent={
              error ? (
                <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
              ) : (
                <EmptyState icon={Bookmark} title="Henüz kaydettiğin vaka yok" description="Akıştaki vakaları kaydet, burada topla." />
              )
            }
            ListFooterComponent={
              cases.length > 0 ? (
                <Text style={[styles.footnote, { color: colors.textSecondary }]}>Kaydettiklerini yalnızca sen görürsün.</Text>
              ) : null
            }
            renderItem={({ item }) => (
              <Pressable onPress={() => setDetailId(item.id)} style={styles.tile} accessibilityRole="button" accessibilityLabel={item.title}>
                {item.images[0] ? (
                  <Image source={{ uri: item.images[0].url }} style={[styles.tileImage, { backgroundColor: colors.surfaceElevated }]} />
                ) : (
                  <View style={[styles.tileImage, { backgroundColor: colors.surfaceElevated }]} />
                )}
                <Text style={styles.tileLabel} numberOfLines={1}>{item.specialties[0] ?? item.title}</Text>
              </Pressable>
            )}
          />
        )}
      </View>
      <CaseDetailModal caseId={detailId} onClose={() => setDetailId(null)} onChanged={handleChanged} />
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md },
  round: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  chipRow: { flexDirection: "row", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "600" },
  grid: { flexDirection: "row", gap: GAP, paddingHorizontal: spacing.md },
  list: { paddingHorizontal: spacing.md },
  column: { gap: GAP, marginBottom: GAP },
  tile: { width: TILE },
  tileImage: { width: TILE, height: TILE * 1.2, borderRadius: 14 },
  tileLabel: {
    position: "absolute",
    left: 8,
    bottom: 8,
    maxWidth: TILE - 16,
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: "hidden",
  },
  error: { textAlign: "center", marginTop: spacing.lg },
  footnote: { fontSize: 12, textAlign: "center", marginTop: spacing.sm },
});
