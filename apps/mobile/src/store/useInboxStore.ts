import { create } from "zustand";
import { AppState } from "react-native";
import { useAuthStore } from "./useAuthStore";
import { getSocket } from "../services/socket";
import * as api from "../services/inboxApi";
import type { MessageItem, SendInviteInput, ThreadSummary } from "../services/inboxApi";

// Mesajlaşmanın TEK istemci durum katmanı. Sunucu tek hakikat kaynağıdır:
//  - HTTP yanıtı ve Socket.IO olayı aynı mesajı getirir → sunucu id'si / clientMessageId ile tekilleştirilir (upsert).
//  - Socket olayları kalıcı geçmişin yerine geçmez: yeniden bağlanınca / uygulama öne gelince sunucudan yeniden eşitlenir.
//  - Okunmamış sayısı thread listesi, header rozeti, Bugün özeti ve sekme rozeti için tek kaynaktan gelir.

const PAGE_LOAD_ERROR = "Yüklenemedi";

interface InboxState {
  threads: ThreadSummary[];
  threadsStatus: "idle" | "loading" | "ready" | "error";
  threadsError: string | null;
  threadsCursor: string | null;
  loadingMoreThreads: boolean;
  unreadThreads: number;
  // threadId → kronolojik (eski → yeni) mesajlar.
  messages: Record<string, MessageItem[]>;
  messagesCursor: Record<string, string | null>;
  messagesStatus: Record<string, "loading" | "ready" | "error">;
  loadingOlder: Record<string, boolean>;
  openThreadId: string | null;
  // Bildirim / derin bağlantıdan açılması istenen sohbet.
  pendingThreadId: string | null;

  loadThreads: () => Promise<void>;
  loadMoreThreads: () => Promise<void>;
  refreshUnread: () => Promise<void>;
  openThread: (thread: ThreadSummary) => Promise<void>;
  closeThread: () => void;
  loadOlderMessages: (threadId: string) => Promise<void>;
  sendText: (threadId: string, body: string) => Promise<void>;
  retryMessage: (threadId: string, clientMessageId: string) => Promise<void>;
  discardFailed: (threadId: string, clientMessageId: string) => void;
  sendInvite: (threadId: string, input: Omit<SendInviteInput, "clientMessageId">) => Promise<void>;
  respondToInvite: (message: MessageItem, input: { action: "accept" } | { action: "propose_alternative"; alternativeAt: string }) => Promise<void>;
  requestOpenThread: (threadId: string | null) => void;
  resync: () => Promise<void>;
  applyNewMessage: (payload: NewMessagePayload) => void;
  applyRead: (payload: ReadPayload) => void;
  applyUpdated: (payload: { threadId: string; message: MessageItem }) => void;
  reset: () => void;
}

export interface NewMessagePayload {
  threadId: string;
  message: MessageItem;
  thread: { id: string; lastMessageAt: string; lastMessagePreview: string; unreadCount: number };
  unreadThreads: number;
}

export interface ReadPayload {
  threadId: string;
  readerId: string;
  messageIds: string[];
  unreadCount: number;
  unreadThreads: number;
}

const initialState = {
  threads: [] as ThreadSummary[],
  threadsStatus: "idle" as const,
  threadsError: null as string | null,
  threadsCursor: null as string | null,
  loadingMoreThreads: false,
  unreadThreads: 0,
  messages: {} as Record<string, MessageItem[]>,
  messagesCursor: {} as Record<string, string | null>,
  messagesStatus: {} as Record<string, "loading" | "ready" | "error">,
  loadingOlder: {} as Record<string, boolean>,
  openThreadId: null as string | null,
  pendingThreadId: null as string | null,
};

export function makeClientMessageId(): string {
  return `c${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function errorMessage(error: unknown, fallback: string): string {
  const anyError = error as { response?: { data?: { message?: string } }; message?: string };
  return anyError?.response?.data?.message ?? anyError?.message ?? fallback;
}

function compareMessages(a: MessageItem, b: MessageItem): number {
  const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
  if (diff !== 0) return diff;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

// Sunucu id'si veya clientMessageId ile eşleşen mesajı değiştirir, yoksa ekler; kronolojik ve kararlı sıralar.
export function upsertMessages(list: MessageItem[], incoming: MessageItem[]): MessageItem[] {
  const result = [...list];
  for (const message of incoming) {
    const index = result.findIndex(
      (existing) => existing.id === message.id || (!!message.clientMessageId && existing.clientMessageId === message.clientMessageId),
    );
    if (index >= 0) {
      // Sunucudan gelen kayıt yerel "gönderiliyor/başarısız" halinin yerini alır; okundu bilgisi geriye gitmez.
      const previous = result[index]!;
      result[index] = { ...previous, ...message, read: previous.read || message.read, status: message.id.startsWith("local:") ? message.status : undefined };
    } else {
      result.push(message);
    }
  }
  return result.sort(compareMessages);
}

function sortThreads(threads: ThreadSummary[]): ThreadSummary[] {
  return [...threads].sort((a, b) => {
    const diff = Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt);
    return diff !== 0 ? diff : a.id < b.id ? 1 : -1;
  });
}

function previewOf(message: MessageItem): string {
  return message.body.length > 200 ? `${message.body.slice(0, 197)}...` : message.body;
}

export const useInboxStore = create<InboxState>((set, get) => ({
  ...initialState,

  async loadThreads() {
    set({ threadsStatus: get().threads.length === 0 ? "loading" : get().threadsStatus, threadsError: null });
    try {
      const page = await api.listThreads();
      set({ threads: sortThreads(page.threads), threadsCursor: page.nextCursor, threadsStatus: "ready", threadsError: null });
      await get().refreshUnread();
    } catch (error) {
      set({ threadsStatus: "error", threadsError: errorMessage(error, "Sohbetler yüklenemedi") });
    }
  },

  async loadMoreThreads() {
    const { threadsCursor, loadingMoreThreads } = get();
    if (!threadsCursor || loadingMoreThreads) return;
    set({ loadingMoreThreads: true });
    try {
      const page = await api.listThreads(threadsCursor);
      set((state) => {
        const known = new Set(state.threads.map((thread) => thread.id));
        return { threads: sortThreads([...state.threads, ...page.threads.filter((thread) => !known.has(thread.id))]), threadsCursor: page.nextCursor };
      });
    } catch {
      // Sessizce yut: kullanıcı tekrar kaydırınca yeniden dener.
    } finally {
      set({ loadingMoreThreads: false });
    }
  },

  async refreshUnread() {
    try {
      set({ unreadThreads: await api.getUnreadThreadCount() });
    } catch {
      // Rozet bir sonraki olayda/eşitlemede düzelir.
    }
  },

  async openThread(thread) {
    const threadId = thread.id;
    set((state) => ({
      openThreadId: threadId,
      messagesStatus: { ...state.messagesStatus, [threadId]: state.messages[threadId] ? "ready" : "loading" },
    }));
    try {
      const page = await api.listMessages(threadId);
      set((state) => ({
        messages: { ...state.messages, [threadId]: upsertMessages(state.messages[threadId] ?? [], page.messages) },
        messagesCursor: { ...state.messagesCursor, [threadId]: state.messagesCursor[threadId] === undefined ? page.nextCursor : state.messagesCursor[threadId] ?? null },
        messagesStatus: { ...state.messagesStatus, [threadId]: "ready" },
      }));
    } catch {
      set((state) => ({ messagesStatus: { ...state.messagesStatus, [threadId]: "error" } }));
      return;
    }
    await markOpenThreadRead(threadId);
  },

  closeThread() {
    set({ openThreadId: null });
    // Liste, sohbetteyken gelen olaylarla zaten güncel; yine de sunucuyla eşitle.
    void get().loadThreads();
  },

  async loadOlderMessages(threadId) {
    const cursor = get().messagesCursor[threadId];
    if (!cursor || get().loadingOlder[threadId]) return;
    set((state) => ({ loadingOlder: { ...state.loadingOlder, [threadId]: true } }));
    try {
      const page = await api.listMessages(threadId, cursor);
      set((state) => ({
        messages: { ...state.messages, [threadId]: upsertMessages(state.messages[threadId] ?? [], page.messages) },
        messagesCursor: { ...state.messagesCursor, [threadId]: page.nextCursor },
      }));
    } catch {
      // Kullanıcı tekrar yukarı kaydırınca yeniden denenir.
    } finally {
      set((state) => ({ loadingOlder: { ...state.loadingOlder, [threadId]: false } }));
    }
  },

  async sendText(threadId, rawBody) {
    const body = rawBody.trim();
    if (!body || body.length > 2000) return;
    const clientMessageId = makeClientMessageId();
    const me = useAuthStore.getState().user?.id ?? "";
    const local: MessageItem = {
      id: `local:${clientMessageId}`,
      threadId,
      senderId: me,
      clientMessageId,
      type: "text",
      body,
      read: false,
      createdAt: new Date().toISOString(),
      status: "sending",
    };
    set((state) => ({ messages: { ...state.messages, [threadId]: upsertMessages(state.messages[threadId] ?? [], [local]) } }));
    await deliver(threadId, local);
  },

  async retryMessage(threadId, clientMessageId) {
    const local = (get().messages[threadId] ?? []).find((message) => message.clientMessageId === clientMessageId && message.status === "failed");
    if (!local) return;
    const retrying = { ...local, status: "sending" as const };
    set((state) => ({ messages: { ...state.messages, [threadId]: replaceLocal(state.messages[threadId] ?? [], retrying) } }));
    await deliver(threadId, retrying);
  },

  discardFailed(threadId, clientMessageId) {
    set((state) => ({
      messages: { ...state.messages, [threadId]: (state.messages[threadId] ?? []).filter((m) => !(m.clientMessageId === clientMessageId && m.status === "failed")) },
    }));
  },

  async sendInvite(threadId, input) {
    const message = await api.sendInterviewInvite(threadId, { ...input, clientMessageId: makeClientMessageId() });
    applyServerMessage(threadId, message);
  },

  async respondToInvite(message, input) {
    // Durum yalnızca SUNUCU onayından sonra değişir (iyimser güncelleme yok).
    const updated = await api.respondToInterviewInvite(message.id, input);
    applyServerMessage(message.threadId, updated, { touchThread: false });
  },

  requestOpenThread(threadId) {
    set({ pendingThreadId: threadId });
  },

  async resync() {
    await get().loadThreads();
    const openId = get().openThreadId;
    if (openId) {
      try {
        const page = await api.listMessages(openId);
        set((state) => ({ messages: { ...state.messages, [openId]: upsertMessages(state.messages[openId] ?? [], page.messages) } }));
        await markOpenThreadRead(openId);
      } catch {
        // Bir sonraki eşitlemede yeniden denenir.
      }
    }
  },

  applyNewMessage(payload) {
    const { threadId, message } = payload;
    const me = useAuthStore.getState().user?.id;
    set((state) => {
      const existingList = state.messages[threadId];
      const messages = existingList ? { ...state.messages, [threadId]: upsertMessages(existingList, [message]) } : state.messages;
      const index = state.threads.findIndex((thread) => thread.id === threadId);
      let threads = state.threads;
      if (index >= 0) {
        threads = sortThreads(
          state.threads.map((thread) =>
            thread.id === threadId
              ? { ...thread, lastMessageAt: payload.thread.lastMessageAt, lastMessagePreview: payload.thread.lastMessagePreview, unreadCount: payload.thread.unreadCount }
              : thread,
          ),
        );
      }
      return { messages, threads, unreadThreads: payload.unreadThreads };
    });
    // Listede olmayan (yeni) sohbet: katılımcı bilgisi için sunucudan çek.
    if (!get().threads.some((thread) => thread.id === threadId)) void get().loadThreads();
    // Açık sohbetteyken gelen karşı taraf mesajı anında okundu işlenir.
    if (get().openThreadId === threadId && message.senderId !== me) void markOpenThreadRead(threadId);
  },

  applyRead(payload) {
    const me = useAuthStore.getState().user?.id;
    set((state) => {
      if (payload.readerId === me) {
        // Aynı hesabın başka oturumunda okundu → burada da sıfırla.
        return {
          threads: state.threads.map((thread) => (thread.id === payload.threadId ? { ...thread, unreadCount: payload.unreadCount } : thread)),
          unreadThreads: payload.unreadThreads,
        };
      }
      // Karşı taraf benim mesajlarımı okudu.
      const ids = new Set(payload.messageIds);
      const list = state.messages[payload.threadId];
      return {
        messages: list ? { ...state.messages, [payload.threadId]: list.map((m) => (ids.has(m.id) ? { ...m, read: true } : m)) } : state.messages,
        unreadThreads: payload.unreadThreads,
      };
    });
  },

  applyUpdated(payload) {
    applyServerMessage(payload.threadId, payload.message, { touchThread: false });
  },

  reset() {
    set({ ...initialState });
  },
}));

function replaceLocal(list: MessageItem[], next: MessageItem): MessageItem[] {
  return list.map((message) => (message.clientMessageId && message.clientMessageId === next.clientMessageId ? next : message));
}

async function deliver(threadId: string, local: MessageItem) {
  try {
    const server = await api.sendMessage(threadId, local.body, local.clientMessageId ?? undefined);
    applyServerMessage(threadId, server);
  } catch {
    // Metin kaybolmaz: yerel mesaj "failed" olarak kalır, kullanıcı tekrar deneyebilir.
    useInboxStore.setState((state) => ({
      messages: { ...state.messages, [threadId]: replaceLocal(state.messages[threadId] ?? [], { ...local, status: "failed" }) },
    }));
  }
}

function applyServerMessage(threadId: string, message: MessageItem, options: { touchThread?: boolean } = {}) {
  const touch = options.touchThread ?? true;
  useInboxStore.setState((state) => {
    const messages = { ...state.messages, [threadId]: upsertMessages(state.messages[threadId] ?? [], [{ ...message, status: undefined }]) };
    if (!touch) return { messages };
    const threads = state.threads.map((thread) =>
      thread.id === threadId && Date.parse(message.createdAt) >= Date.parse(thread.lastMessageAt)
        ? { ...thread, lastMessageAt: message.createdAt, lastMessagePreview: previewOf(message) }
        : thread,
    );
    return { messages, threads: sortThreads(threads) };
  });
}

async function markOpenThreadRead(threadId: string) {
  try {
    const result = await api.markThreadRead(threadId);
    useInboxStore.setState((state) => ({
      threads: state.threads.map((thread) => (thread.id === threadId ? { ...thread, unreadCount: 0 } : thread)),
      unreadThreads: result.unreadThreads,
    }));
  } catch {
    // Okundu işareti bir sonraki eşitlemede yeniden denenir.
  }
}

// ---- Socket.IO bağlantısı ----

// Dinleyicileri mevcut sokete bağlar ve söker (token yenilenince getSocket() yeni soket üretir → yeniden çağrılır).
export function startInboxSync(): () => void {
  const socket = getSocket();
  if (!socket) return () => undefined;

  const onNew = (payload: NewMessagePayload) => useInboxStore.getState().applyNewMessage(payload);
  const onRead = (payload: ReadPayload) => useInboxStore.getState().applyRead(payload);
  const onUpdated = (payload: { threadId: string; message: MessageItem }) => useInboxStore.getState().applyUpdated(payload);
  let connectedOnce = false;
  const onConnect = () => {
    // İlk bağlantı: tam yükleme. Sonrakiler (yeniden bağlanma): kaçırılan mesajları sunucudan yakala.
    if (connectedOnce) void useInboxStore.getState().resync();
    else void useInboxStore.getState().loadThreads();
    connectedOnce = true;
  };
  const appStateSubscription = AppState.addEventListener("change", (state) => {
    if (state === "active") void useInboxStore.getState().resync();
  });

  socket.on("message:new", onNew);
  socket.on("message:read", onRead);
  socket.on("message:updated", onUpdated);
  socket.on("connect", onConnect);
  if (socket.connected) onConnect();

  return () => {
    socket.off("message:new", onNew);
    socket.off("message:read", onRead);
    socket.off("message:updated", onUpdated);
    socket.off("connect", onConnect);
    appStateSubscription.remove();
  };
}

export function stopInboxSync() {
  useInboxStore.getState().reset();
}

export { PAGE_LOAD_ERROR };
