import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SwipeBackModal } from "../../../components/SwipeBackModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, Briefcase, CalendarClock, ChevronLeft, Eye, MessageCircle, ShieldCheck } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { spacing } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { useInboxStore } from "../../../store/useInboxStore";
import { EmptyState } from "../../../components/EmptyState";
import { Skeleton } from "../../../components/Skeleton";
import {
  getNotifications,
  markNotificationRead,
  type NotificationItem,
  type NotificationType,
} from "../../../services/notificationApi";

interface NotificationsModalProps {
  visible: boolean;
  onClose: () => void;
}

const TYPE_ICON = {
  kyc_status: ShieldCheck,
  new_application: Briefcase,
  application_status: Eye,
  new_message: MessageCircle,
  interview_invite: CalendarClock,
} as Record<NotificationType, typeof Bell>;

type Group = "today" | "week" | "older";
const GROUP_LABEL: Record<Group, string> = { today: "BUGÜN", week: "BU HAFTA", older: "DAHA ESKİ" };

function groupOf(iso: string): Group {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "today";
  return now.getTime() - date.getTime() < 7 * 86400000 ? "week" : "older";
}

function timeLabel(iso: string, group: Group): string {
  const date = new Date(iso);
  if (group === "today") return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  if (group === "week") return date.toLocaleDateString("tr-TR", { weekday: "long" });
  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}

// Figma O9 · Bildirimler — tam ekran, BUGÜN / BU HAFTA grupları, ikonlu satırlar, okunmamış nokta.
export function NotificationsModal({ visible, onClose }: NotificationsModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setLoading(true);
    setError(null);
    getNotifications()
      .then(setNotifications)
      .catch((err) => setError(getApiErrorMessage(err, "Bildirimler yüklenemedi")))
      .finally(() => setLoading(false));
  }, [visible]);

  async function handlePress(notification: NotificationItem) {
    if (notification.link?.kind === "thread") {
      // Bildirim → doğru sohbet (açılınca okundu işaretlenir).
      onClose();
      useInboxStore.getState().requestOpenThread(notification.link.id);
    }
    if (notification.read) {
      return;
    }
    setNotifications((current) => current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)));
    try {
      await markNotificationRead(notification.id);
    } catch {
      // sessizce yut, bir sonraki açılışta liste yeniden yüklenir
    }
  }

  const grouped = useMemo(() => {
    const result: Record<Group, NotificationItem[]> = { today: [], week: [], older: [] };
    for (const item of notifications) result[groupOf(item.createdAt)].push(item);
    return result;
  }, [notifications]);

  return (
    <SwipeBackModal visible={visible} animationType="slide" onClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            style={[styles.roundButton, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Geri"
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Bildirimler</Text>
          <View style={styles.roundButton} />
        </View>

        {loading ? (
          <View style={styles.list}>
            <Skeleton height={64} style={styles.skeleton} />
            <Skeleton height={64} style={styles.skeleton} />
            <Skeleton height={64} style={styles.skeleton} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.lg }]}>
            {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
            {!error && notifications.length === 0 ? <EmptyState icon={Bell} title="Henüz bildirimin yok" /> : null}
            {(["today", "week", "older"] as const).map((group) =>
              grouped[group].length === 0 ? null : (
                <View key={group}>
                  <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>{GROUP_LABEL[group]}</Text>
                  <View style={[styles.card, { backgroundColor: colors.surface }]}>
                    {grouped[group].map((notification, index) => {
                      const Icon = TYPE_ICON[notification.type] ?? Bell;
                      return (
                        <Pressable
                          key={notification.id}
                          style={[
                            styles.row,
                            index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                          ]}
                          onPress={() => handlePress(notification)}
                          accessibilityRole="button"
                        >
                          <View style={[styles.iconCircle, { backgroundColor: colors.iceBg }]}>
                            <Icon size={16} color={colors.accentBlue} />
                          </View>
                          <View style={styles.rowBody}>
                            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{notification.title}</Text>
                            {notification.body ? (
                              <Text style={[styles.rowText, { color: colors.textSecondary }]} numberOfLines={2}>
                                {notification.body}
                              </Text>
                            ) : null}
                            <Text style={[styles.rowTime, { color: colors.textTertiary }]}>
                              {timeLabel(notification.createdAt, group)}
                            </Text>
                          </View>
                          {!notification.read ? <View style={[styles.dot, { backgroundColor: colors.accentBlue }]} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ),
            )}
          </ScrollView>
        )}
      </View>
    </SwipeBackModal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  roundButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  list: { paddingHorizontal: spacing.md },
  skeleton: { marginBottom: spacing.sm },
  error: { marginBottom: spacing.sm },
  groupLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, marginTop: spacing.md, marginBottom: spacing.sm },
  card: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  iconCircle: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 13, fontWeight: "600", lineHeight: 18 },
  rowText: { fontSize: 12, marginTop: 2 },
  rowTime: { fontSize: 11, marginTop: 3 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
