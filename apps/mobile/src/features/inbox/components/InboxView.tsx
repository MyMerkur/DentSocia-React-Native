import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTabBarInset } from "../../../navigation/useTabBarInset";
import { ArrowUp, CalendarPlus, ChevronLeft, MessageCircle, RotateCcw, Search } from "lucide-react-native";
import { getApiErrorMessage } from "@dentsocia/api-client";
import { EMPLOYER_ROLES } from "@dentsocia/shared-constants";
import { radii, spacing, typography } from "@dentsocia/ui-tokens";
import { useTheme } from "../../../store/useThemeStore";
import { useAuthStore } from "../../../store/useAuthStore";
import { useTabBarStore } from "../../../store/useTabBarStore";
import { useInboxStore } from "../../../store/useInboxStore";
import { Avatar } from "../../../components/Avatar";
import { BrandSpinner } from "../../../components/BrandSpinner";
import { EmptyState } from "../../../components/EmptyState";
import { ReportModal } from "../../../components/ReportModal";
import {
  getThread,
  startThread,
  type MessageItem,
  type ThreadCategory,
  type ThreadContextType,
  type ThreadSummary,
} from "../../../services/inboxApi";
import { formatBubbleTime, formatThreadTime } from "../utils/inboxFormat";
import { InterviewInviteCard } from "./InterviewInviteCard";
import { InviteComposerSheet } from "./InviteComposerSheet";

interface InboxViewProps {
  // Modal içinde ("sheet") "Kapat" düğmesi için.
  onClose?: () => void;
  active?: boolean;
  // "screen": Mesajlar sekmesi (Figma O7 — büyük başlık, safe area). "sheet": modal içinde kompakt.
  variant?: "screen" | "sheet";
  startTarget?: { userId: string; context?: { type: ThreadContextType; id?: string } } | null;
}

const CATEGORY_LABELS: Record<"all" | ThreadCategory, string> = {
  all: "Tümü",
  job: "İş",
  case: "Vaka",
  general: "Genel",
};
const MAX_LENGTH = 2000;
const EMPTY_MESSAGES: MessageItem[] = [];

// Figma O7 (Mesajlar listesi) + O8 (Sohbet). Tüm durum useInboxStore'dadır: sunucu tek hakikat kaynağı,
// HTTP + Socket.IO aynı mesajı tekilleştirir. Bu bileşen yalnızca çizer ve kullanıcı eylemlerini store'a iletir.
export function InboxView({ onClose, active = true, variant = "sheet", startTarget }: InboxViewProps) {
  const tabInset = useTabBarInset();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isScreen = variant === "screen";
  const currentUserId = useAuthStore((state) => state.user?.id);
  const role = useAuthStore((state) => state.user?.role);
  const isEmployer = role ? (EMPLOYER_ROLES as readonly string[]).includes(role) : false;

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | ThreadCategory>("all");
  const [activeThread, setActiveThread] = useState<ThreadSummary | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [inviteVisible, setInviteVisible] = useState(false);
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  const threads = useInboxStore((state) => state.threads);
  const threadsStatus = useInboxStore((state) => state.threadsStatus);
  const threadsError = useInboxStore((state) => state.threadsError);
  const loadThreads = useInboxStore((state) => state.loadThreads);
  const loadMoreThreads = useInboxStore((state) => state.loadMoreThreads);
  const openThreadInStore = useInboxStore((state) => state.openThread);
  const closeThreadInStore = useInboxStore((state) => state.closeThread);
  const loadOlder = useInboxStore((state) => state.loadOlderMessages);
  const sendText = useInboxStore((state) => state.sendText);
  const retryMessage = useInboxStore((state) => state.retryMessage);
  const discardFailed = useInboxStore((state) => state.discardFailed);
  const pendingThreadId = useInboxStore((state) => state.pendingThreadId);
  const requestOpenThread = useInboxStore((state) => state.requestOpenThread);
  const messages = useInboxStore((state) => (activeThread ? state.messages[activeThread.id] : undefined)) ?? EMPTY_MESSAGES;
  const messagesStatus = useInboxStore((state) => (activeThread ? state.messagesStatus[activeThread.id] : undefined));
  const loadingOlder = useInboxStore((state) => (activeThread ? state.loadingOlder[activeThread.id] : false));
  const refreshing = threadsStatus === "loading" && threads.length > 0;

  const openThread = useCallback(
    (thread: ThreadSummary) => {
      setActiveThread(thread);
      void openThreadInStore(thread);
    },
    [openThreadInStore],
  );

  // Liste açılışı / bağlamsal "mesaj yaz" başlangıcı.
  useEffect(() => {
    if (!active) {
      setActiveThread(null);
      return;
    }
    if (startTarget) {
      setStarting(true);
      setStartError(null);
      startThread(startTarget.userId, startTarget.context)
        .then(openThread)
        .catch((err) => setStartError(getApiErrorMessage(err, "Sohbet başlatılamadı")))
        .finally(() => setStarting(false));
      return;
    }
    void loadThreads();
  }, [active, startTarget, loadThreads, openThread]);

  // Bildirim / derin bağlantı: istenen sohbeti aç (okundu işareti openThread içinde işlenir).
  useEffect(() => {
    if (!active || !isScreen || !pendingThreadId) return;
    requestOpenThread(null);
    setStartError(null);
    getThread(pendingThreadId)
      .then(openThread)
      .catch((err) => setStartError(getApiErrorMessage(err, "Sohbet açılamadı")));
  }, [active, isScreen, pendingThreadId, requestOpenThread, openThread]);

  // Sohbet içindeyken yüzen alt sekme çubuğu gizlenir: yazma alanı çubukla çakışmaz.
  const setTabBarHidden = useTabBarStore((state) => state.setHidden);
  useEffect(() => {
    if (!isScreen) return;
    setTabBarHidden(activeThread !== null);
    return () => setTabBarHidden(false);
  }, [isScreen, activeThread, setTabBarHidden]);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function handleSend() {
    const body = messageText.trim();
    if (!body || !activeThread) return;
    setMessageText("");
    void sendText(activeThread.id, body);
  }

  function handleBack() {
    setActiveThread(null);
    setMessageText("");
    closeThreadInStore();
  }

  function handleCloseSheet() {
    setMessageText("");
    onClose?.();
  }

  function handleMessageLongPress(message: MessageItem) {
    if (message.senderId === currentUserId || message.id.startsWith("local:")) return;
    const report = () => setReportTarget(message.id);
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions({ options: ["Mesajı bildir", "Vazgeç"], cancelButtonIndex: 1, destructiveButtonIndex: 0 }, (index) => {
        if (index === 0) report();
      });
    } else {
      Alert.alert("Mesaj", undefined, [{ text: "Mesajı bildir", onPress: report }, { text: "Vazgeç", style: "cancel" }]);
    }
  }

  const needle = query.trim().toLocaleLowerCase("tr-TR");
  const filteredThreads = useMemo(
    () =>
      threads.filter((thread) => {
        if (categoryFilter !== "all" && thread.category !== categoryFilter) return false;
        if (!needle) return true;
        return [thread.participant.displayName, thread.lastMessagePreview].some((text) => text.toLocaleLowerCase("tr-TR").includes(needle));
      }),
    [threads, categoryFilter, needle],
  );

  // Ters (inverted) liste: en yeni mesaj altta; eski mesajlar yukarı kaydırınca yüklenir.
  const invertedMessages = useMemo(() => [...messages].reverse(), [messages]);

  const view = activeThread ? "thread" : "list";
  const composerBottom = isScreen ? (keyboardOpen ? spacing.sm : insets.bottom + spacing.sm) : spacing.sm;

  function renderMessage({ item }: { item: MessageItem }) {
    const own = item.senderId === currentUserId;
    if (item.type === "interview_invite" && item.invite) {
      return <InterviewInviteCard message={item} mine={own} inviterName={activeThread?.participant.displayName ?? ""} />;
    }
    const failed = item.status === "failed";
    return (
      <View style={own ? styles.rowOwn : styles.rowOther}>
        <Pressable
          onLongPress={() => handleMessageLongPress(item)}
          delayLongPress={350}
          style={[
            styles.bubble,
            own ? styles.bubbleOwn : styles.bubbleOther,
            { backgroundColor: own ? colors.accentBlue : colors.surface, opacity: item.status === "sending" ? 0.7 : 1 },
          ]}
          accessibilityLabel={`${own ? "Sen" : activeThread?.participant.displayName}: ${item.body}`}
        >
          <Text style={[styles.bubbleText, { color: own ? colors.textOnAccent : colors.textPrimary }]}>{item.body}</Text>
          <Text style={[styles.bubbleTime, { color: own ? colors.textOnAccent : colors.textTertiary }]}>{item.status === "sending" ? "Gönderiliyor…" : formatBubbleTime(item.createdAt)}</Text>
        </Pressable>
        {failed ? (
          <View style={styles.failedRow}>
            <Pressable onPress={() => retryMessage(item.threadId, item.clientMessageId!)} style={styles.failedAction} accessibilityRole="button" accessibilityLabel="Mesajı tekrar gönder">
              <RotateCcw size={13} color={colors.danger} />
              <Text style={[styles.failedText, { color: colors.danger }]}>Gönderilemedi · Tekrar dene</Text>
            </Pressable>
            <Pressable onPress={() => discardFailed(item.threadId, item.clientMessageId!)} accessibilityRole="button" accessibilityLabel="Gönderilemeyen mesajı sil">
              <Text style={[styles.failedText, { color: colors.textTertiary }]}>Sil</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flexFill, isScreen && { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        {view === "thread" ? (
          <Pressable onPress={handleBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="Geri" style={[styles.roundButton, { backgroundColor: colors.surface }]}>
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <Text style={[isScreen ? styles.bigTitle : styles.title, { color: colors.textPrimary }]}>Mesajlar</Text>
        )}
        {view === "thread" ? (
          <Text style={[styles.title, styles.threadTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {activeThread?.participant.displayName}
          </Text>
        ) : null}
        {view === "thread" ? (
          isEmployer ? (
            <Pressable onPress={() => setInviteVisible(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Görüşme daveti gönder" style={[styles.roundButton, { backgroundColor: colors.surface }]}>
              <CalendarPlus size={18} color={colors.textPrimary} />
            </Pressable>
          ) : (
            <View style={styles.roundButton} />
          )
        ) : null}
        {onClose && view === "list" ? (
          <TouchableOpacity onPress={handleCloseSheet} accessibilityRole="button" accessibilityLabel="Kapat">
            <Text style={[styles.closeText, { color: colors.accentGold }]}>Kapat</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {startError ? <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">{startError}</Text> : null}

      {view === "list" ? (
        <>
          {starting ? (
            <View style={styles.loader}>
              <BrandSpinner />
            </View>
          ) : null}
          <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Search size={16} color={colors.textTertiary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Ara"
              placeholderTextColor={colors.textTertiary}
              style={[styles.searchInput, { color: colors.textPrimary }]}
              accessibilityLabel="Sohbetlerde ara"
            />
          </View>
          <View style={styles.filterRow}>
            {(["all", "job", "case", "general"] as const).map((category) => {
              const activeChip = categoryFilter === category;
              return (
                <Pressable
                  key={category}
                  style={[styles.filterChip, { borderColor: colors.border, backgroundColor: activeChip ? colors.textPrimary : colors.surface }]}
                  onPress={() => setCategoryFilter(category)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: activeChip }}
                >
                  <Text style={[styles.filterChipText, { color: activeChip ? colors.background : colors.textPrimary }]}>{CATEGORY_LABELS[category]}</Text>
                </Pressable>
              );
            })}
          </View>

          {threadsStatus === "loading" && threads.length === 0 ? (
            <View style={styles.loader} accessibilityLabel="Sohbetler yükleniyor">
              <BrandSpinner />
            </View>
          ) : threadsStatus === "error" && threads.length === 0 ? (
            <View style={styles.centered}>
              <Text style={[styles.errorText, { color: colors.danger }]} accessibilityRole="alert">{threadsError ?? "Sohbetler yüklenemedi"}</Text>
              <Pressable onPress={() => loadThreads()} style={[styles.retryButton, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel="Tekrar dene">
                <Text style={[styles.retryText, { color: colors.textPrimary }]}>Tekrar dene</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={filteredThreads}
              keyExtractor={(thread) => thread.id}
              contentContainerStyle={[styles.listContent, isScreen && { paddingBottom: tabInset }]}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadThreads()} tintColor={colors.accentBlue} />}
              onEndReached={() => loadMoreThreads()}
              onEndReachedThreshold={0.4}
              ListEmptyComponent={
                <EmptyState
                  icon={MessageCircle}
                  title={threads.length === 0 ? "Henüz bir sohbetin yok" : "Sonuç bulunamadı"}
                  description={threads.length === 0 ? undefined : "Aramayı veya filtreyi değiştirmeyi dene."}
                />
              }
              renderItem={({ item: thread, index }) => {
                const unread = thread.unreadCount > 0;
                return (
                  <TouchableOpacity
                    style={[
                      styles.threadRow,
                      { backgroundColor: colors.surface },
                      index === 0 && styles.rowFirst,
                      index === filteredThreads.length - 1 && styles.rowLast,
                      index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                    ]}
                    onPress={() => openThread(thread)}
                    accessibilityRole="button"
                    accessibilityLabel={`${thread.participant.displayName}${unread ? `, ${thread.unreadCount} okunmamış mesaj` : ""}`}
                  >
                    <Avatar name={thread.participant.displayName} imageUrl={thread.participant.avatarUrl} size="md" />
                    <View style={styles.threadContent}>
                      <View style={styles.threadHeader}>
                        <Text style={[styles.threadName, { color: colors.textPrimary }]} numberOfLines={1}>
                          {thread.participant.displayName}
                        </Text>
                        <Text style={[styles.threadTime, { color: colors.textTertiary }]}>{formatThreadTime(thread.lastMessageAt)}</Text>
                      </View>
                      <View style={styles.threadHeader}>
                        <Text
                          style={[styles.threadPreview, { color: unread ? colors.textPrimary : colors.textSecondary }, unread && styles.threadPreviewUnread]}
                          numberOfLines={1}
                        >
                          {thread.lastMessagePreview}
                        </Text>
                        {unread ? <View style={[styles.unreadDot, { backgroundColor: colors.accentBlue }]} /> : null}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </>
      ) : (
        <>
          {activeThread?.context?.label ? (
            <View style={[styles.contextPill, { backgroundColor: colors.surface }]} accessibilityLabel={`Bağlam: ${activeThread.context.label}`}>
              <Text style={[styles.contextText, { color: colors.textSecondary }]} numberOfLines={1}>
                {activeThread.category === "job" ? "İlan" : activeThread.category === "case" ? "Vaka" : "Bağlam"}: {activeThread.context.label}
              </Text>
            </View>
          ) : null}

          {messagesStatus === "loading" && messages.length === 0 ? (
            <View style={styles.loader} accessibilityLabel="Mesajlar yükleniyor">
              <BrandSpinner />
            </View>
          ) : messagesStatus === "error" && messages.length === 0 ? (
            <View style={styles.centered}>
              <Text style={[styles.errorText, { color: colors.danger }]} accessibilityRole="alert">Mesajlar yüklenemedi</Text>
              <Pressable onPress={() => activeThread && openThreadInStore(activeThread)} style={[styles.retryButton, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel="Tekrar dene">
                <Text style={[styles.retryText, { color: colors.textPrimary }]}>Tekrar dene</Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              inverted
              data={invertedMessages}
              keyExtractor={(message) => message.clientMessageId ?? message.id}
              renderItem={renderMessage}
              style={styles.messagesScroll}
              contentContainerStyle={styles.messagesContent}
              keyboardShouldPersistTaps="handled"
              onEndReached={() => activeThread && loadOlder(activeThread.id)}
              onEndReachedThreshold={0.3}
              // Eski mesajlar yüklenirken / yeni mesaj gelirken okuyucunun konumu zorla bozulmaz;
              // en alta yakınsa yeni mesaja kayar.
              maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 60 }}
              ListFooterComponent={loadingOlder ? <BrandSpinner /> : null}
              ListEmptyComponent={
                <View style={styles.invertedEmpty}>
                  <Text style={[styles.emptyThread, { color: colors.textSecondary }]}>Henüz mesaj yok. İlk mesajı sen yaz.</Text>
                </View>
              }
            />
          )}

          <View style={[styles.composerRow, { paddingBottom: composerBottom }]}>
            <TextInput
              style={[styles.composerInput, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.textPrimary }]}
              placeholder="Mesaj yaz"
              placeholderTextColor={colors.textTertiary}
              value={messageText}
              onChangeText={setMessageText}
              maxLength={MAX_LENGTH}
              multiline
              accessibilityLabel="Mesaj yaz"
            />
            <Pressable
              onPress={handleSend}
              disabled={!messageText.trim()}
              style={[styles.sendButton, { backgroundColor: colors.accentBlue, opacity: messageText.trim() ? 1 : 0.45 }]}
              accessibilityRole="button"
              accessibilityLabel="Mesajı gönder"
            >
              <ArrowUp size={18} color={colors.textOnAccent} />
            </Pressable>
          </View>

          {activeThread ? <InviteComposerSheet visible={inviteVisible} threadId={activeThread.id} onClose={() => setInviteVisible(false)} /> : null}
          <ReportModal visible={reportTarget !== null} onClose={() => setReportTarget(null)} targetType="message" targetId={reportTarget ?? ""} />
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flexFill: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm, gap: spacing.sm },
  title: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, flexShrink: 1 },
  bigTitle: { fontSize: 32, lineHeight: 38, fontWeight: "800" },
  threadTitle: { flex: 1, textAlign: "center" },
  roundButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  closeText: { fontSize: typography.sizes.sm },
  loader: { alignItems: "center", marginVertical: spacing.xl },
  centered: { alignItems: "center", marginVertical: spacing.xl, gap: spacing.sm },
  error: { marginBottom: spacing.sm },
  errorText: { fontSize: 14, textAlign: "center" },
  retryButton: { borderWidth: 1, borderRadius: radii.pill, paddingHorizontal: 18, height: 38, alignItems: "center", justifyContent: "center" },
  retryText: { fontSize: 13.5, fontWeight: "700" },
  search: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 42 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  filterRow: { flexDirection: "row", gap: 8, paddingVertical: spacing.sm },
  filterChip: { borderRadius: radii.pill, paddingHorizontal: 14, height: 32, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  filterChipText: { fontSize: 13, fontWeight: typography.weights.semibold },
  listContent: { paddingBottom: spacing.xl },
  threadRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  rowFirst: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  rowLast: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  threadContent: { flex: 1 },
  threadHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  threadName: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  threadTime: { fontSize: 11 },
  threadPreview: { fontSize: 13, marginTop: 2, flex: 1 },
  threadPreviewUnread: { fontWeight: "700" },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 2 },
  contextPill: { alignSelf: "center", maxWidth: "90%", borderRadius: radii.pill, paddingHorizontal: 12, paddingVertical: 5, marginBottom: spacing.xs },
  contextText: { fontSize: 12, fontWeight: "600" },
  messagesScroll: { flex: 1 },
  messagesContent: { paddingVertical: spacing.sm },
  invertedEmpty: { transform: [{ scaleY: -1 }], alignItems: "center", paddingVertical: spacing.xl },
  emptyThread: { fontSize: 13.5 },
  rowOwn: { alignItems: "flex-end", marginBottom: spacing.sm },
  rowOther: { alignItems: "flex-start", marginBottom: spacing.sm },
  bubble: { maxWidth: "80%", borderRadius: 16, paddingHorizontal: 14, paddingTop: 9, paddingBottom: 6 },
  bubbleOwn: { borderBottomRightRadius: 4 },
  bubbleOther: { borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, lineHeight: 19 },
  bubbleTime: { fontSize: 10, marginTop: 2, alignSelf: "flex-end", opacity: 0.75 },
  failedRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 4 },
  failedAction: { flexDirection: "row", alignItems: "center", gap: 4 },
  failedText: { fontSize: 12, fontWeight: "600" },
  composerRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, paddingTop: spacing.sm },
  composerInput: { flex: 1, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, maxHeight: 110, fontSize: 14 },
  sendButton: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});
