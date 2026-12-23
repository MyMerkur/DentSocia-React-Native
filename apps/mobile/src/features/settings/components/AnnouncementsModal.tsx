import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Megaphone } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";
import { getAnnouncements, type AnnouncementItem } from "../../../services/announcementApi";
import { relativeTime } from "../../cases/relativeTime";
import { SettingsScaffold } from "./SettingsScaffold";

interface AnnouncementsModalProps {
  visible: boolean;
  onClose: () => void;
}

// Figma O11 · Duyurular — salt okunur; "Rehber" (editorial) / "Platform" (system) etiketli kartlar.
export function AnnouncementsModal({ visible, onClose }: AnnouncementsModalProps) {
  const { colors } = useTheme();
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getAnnouncements()
      .then((page) => {
        setItems(page.announcements);
        setNextCursor(page.nextCursor);
      })
      .catch((err) => setError(getApiErrorMessage(err, "Duyurular yüklenemedi")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  function loadMore() {
    if (!nextCursor) return;
    getAnnouncements(nextCursor)
      .then((page) => {
        setItems((current) => [...current, ...page.announcements]);
        setNextCursor(page.nextCursor);
      })
      .catch((err) => setError(getApiErrorMessage(err, "Duyurular yüklenemedi")));
  }

  return (
    <SettingsScaffold visible={visible} title="Duyurular" onClose={onClose}>
      {loading ? <Skeleton height={80} radius={16} /> : null}
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState icon={Megaphone} title="Henüz duyuru yok" description="Yeni duyurular burada görünecek." />
      ) : null}
      {items.map((item) => (
        <View key={item.id} style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.kind, { color: colors.textSecondary }]}>
            {item.type === "editorial" ? "REHBER" : "PLATFORM"} · {relativeTime(item.createdAt)}
          </Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
          {item.body ? (
            <Text style={[styles.body, { color: colors.textSecondary }]} numberOfLines={3}>
              {item.body}
            </Text>
          ) : null}
        </View>
      ))}
      {nextCursor ? (
        <Text onPress={loadMore} style={[styles.more, { color: colors.accentBlue }]} accessibilityRole="button">
          Daha fazla göster
        </Text>
      ) : null}
      {items.length > 0 ? (
        <Text style={[styles.footnote, { color: colors.textTertiary }]}>Duyurular yalnızca okunur. Yorum ve beğeni yoktur.</Text>
      ) : null}
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 14, marginBottom: spacing.sm },
  kind: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  title: { fontSize: 14, fontWeight: "800", marginTop: 4 },
  body: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  error: { textAlign: "center", marginTop: spacing.md },
  more: { textAlign: "center", fontSize: 13, fontWeight: "700", paddingVertical: spacing.sm },
  footnote: { fontSize: 11, textAlign: "center", marginTop: spacing.md },
});
