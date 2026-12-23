import { useInboxStore, upsertMessages } from "../src/store/useInboxStore";
import * as api from "../src/services/inboxApi";
import { useAuthStore } from "../src/store/useAuthStore";
import { parseThreadLink, buildThreadLink } from "../src/features/inbox/utils/threadLink";
import { formatInviteWhen, buildSlotDate } from "../src/features/inbox/utils/inboxFormat";

jest.mock("../src/services/authApi", () => ({ apiClient: {}, API_BASE_URL: "http://test" }));
jest.mock("../src/services/inboxApi", () => ({
  startThread: jest.fn(),
  getThread: jest.fn(),
  listThreads: jest.fn(),
  listMessages: jest.fn(),
  sendMessage: jest.fn(),
  markThreadRead: jest.fn(),
  getUnreadThreadCount: jest.fn(),
  sendInterviewInvite: jest.fn(),
  respondToInterviewInvite: jest.fn(),
}));
jest.mock("../src/services/socket", () => ({ getSocket: () => null }));

const mocked = api as jest.Mocked<typeof api>;
const ME = "a".repeat(24);
const OTHER = "b".repeat(24);
const T1 = "1".repeat(24);
const T2 = "2".repeat(24);

function thread(id: string, overrides: Partial<api.ThreadSummary> = {}): api.ThreadSummary {
  return {
    id,
    category: "general",
    participant: { id: OTHER, displayName: "Dr. Test", avatarUrl: null },
    lastMessageAt: "2026-01-01T10:00:00.000Z",
    lastMessagePreview: "eski",
    unreadCount: 0,
    ...overrides,
  };
}

function msg(id: string, senderId: string, createdAt: string, extra: Partial<api.MessageItem> = {}): api.MessageItem {
  return { id, threadId: T1, senderId, body: `m-${id}`, read: false, createdAt, clientMessageId: null, type: "text", ...extra };
}

beforeEach(() => {
  jest.resetAllMocks();
  useInboxStore.getState().reset();
  useAuthStore.setState({ user: { id: ME } as never });
  mocked.markThreadRead.mockResolvedValue({ updated: 0, unreadThreads: 0 });
  mocked.getUnreadThreadCount.mockResolvedValue(0);
});

describe("upsertMessages", () => {
  it("dedupes by server id and by clientMessageId, keeps chronological order", () => {
    const local = msg("local:c1", ME, "2026-01-01T10:00:05.000Z", { clientMessageId: "c1", status: "sending" });
    const server = msg("s1", ME, "2026-01-01T10:00:06.000Z", { clientMessageId: "c1" });
    const earlier = msg("s0", OTHER, "2026-01-01T10:00:01.000Z");
    const merged = upsertMessages(upsertMessages([local], [server]), [server, earlier]);
    expect(merged.map((m) => m.id)).toEqual(["s0", "s1"]);
    expect(merged[1]!.status).toBeUndefined();
  });

  it("breaks createdAt ties by id and never un-reads a message", () => {
    const a = msg("b", OTHER, "2026-01-01T10:00:00.000Z", { read: true });
    const b = msg("a", OTHER, "2026-01-01T10:00:00.000Z");
    const merged = upsertMessages([a], [b, { ...a, read: false }]);
    expect(merged.map((m) => m.id)).toEqual(["a", "b"]);
    expect(merged[1]!.read).toBe(true);
  });
});

describe("realtime handling", () => {
  it("appends a socket message to a loaded thread, updates preview/order/unread and dedupes the HTTP+socket pair", () => {
    useInboxStore.setState({
      threads: [thread(T1, { lastMessageAt: "2026-01-01T09:00:00.000Z" }), thread(T2, { lastMessageAt: "2026-01-01T09:30:00.000Z" })],
      messages: { [T1]: [msg("s0", OTHER, "2026-01-01T09:00:00.000Z")] },
    });
    const incoming = msg("s1", OTHER, "2026-01-01T11:00:00.000Z");
    const payload = { threadId: T1, message: incoming, thread: { id: T1, lastMessageAt: incoming.createdAt, lastMessagePreview: "yeni", unreadCount: 1 }, unreadThreads: 1 };
    useInboxStore.getState().applyNewMessage(payload);
    useInboxStore.getState().applyNewMessage(payload);

    const state = useInboxStore.getState();
    expect(state.messages[T1]!.map((m) => m.id)).toEqual(["s0", "s1"]);
    expect(state.threads.map((t) => t.id)).toEqual([T1, T2]);
    expect(state.threads[0]).toMatchObject({ lastMessagePreview: "yeni", unreadCount: 1 });
    expect(state.unreadThreads).toBe(1);
  });

  it("marks incoming messages read immediately when that thread is open", async () => {
    mocked.markThreadRead.mockResolvedValue({ updated: 1, unreadThreads: 0 });
    useInboxStore.setState({ threads: [thread(T1)], openThreadId: T1, messages: { [T1]: [] } });
    const incoming = msg("s1", OTHER, "2026-01-01T11:00:00.000Z");
    useInboxStore.getState().applyNewMessage({ threadId: T1, message: incoming, thread: { id: T1, lastMessageAt: incoming.createdAt, lastMessagePreview: "x", unreadCount: 1 }, unreadThreads: 1 });
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
    expect(mocked.markThreadRead).toHaveBeenCalledWith(T1);
    expect(useInboxStore.getState().threads[0]!.unreadCount).toBe(0);
    expect(useInboxStore.getState().unreadThreads).toBe(0);
  });

  it("does not mark read for my own echo or for a closed thread", () => {
    useInboxStore.setState({ threads: [thread(T1)], openThreadId: null, messages: {} });
    const incoming = msg("s1", OTHER, "2026-01-01T11:00:00.000Z");
    useInboxStore.getState().applyNewMessage({ threadId: T1, message: incoming, thread: { id: T1, lastMessageAt: incoming.createdAt, lastMessagePreview: "x", unreadCount: 1 }, unreadThreads: 1 });
    expect(mocked.markThreadRead).not.toHaveBeenCalled();
    expect(useInboxStore.getState().threads[0]!.unreadCount).toBe(1);
  });

  it("fetches the thread list when a message arrives for an unknown thread", async () => {
    mocked.listThreads.mockResolvedValue({ threads: [thread(T2, { unreadCount: 1 })], nextCursor: null });
    const incoming = msg("s1", OTHER, "2026-01-01T11:00:00.000Z", { threadId: T2 });
    useInboxStore.getState().applyNewMessage({ threadId: T2, message: incoming, thread: { id: T2, lastMessageAt: incoming.createdAt, lastMessagePreview: "x", unreadCount: 1 }, unreadThreads: 1 });
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
    expect(mocked.listThreads).toHaveBeenCalled();
    expect(useInboxStore.getState().threads.map((t) => t.id)).toEqual([T2]);
  });

  it("read event from the other user flags my messages read; from my other session zeroes unread", () => {
    useInboxStore.setState({
      threads: [thread(T1, { unreadCount: 2 })],
      messages: { [T1]: [msg("m1", ME, "2026-01-01T10:00:00.000Z"), msg("m2", ME, "2026-01-01T10:01:00.000Z")] },
      unreadThreads: 1,
    });
    useInboxStore.getState().applyRead({ threadId: T1, readerId: OTHER, messageIds: ["m1"], unreadCount: 0, unreadThreads: 1 });
    expect(useInboxStore.getState().messages[T1]!.map((m) => m.read)).toEqual([true, false]);
    useInboxStore.getState().applyRead({ threadId: T1, readerId: ME, messageIds: [], unreadCount: 0, unreadThreads: 0 });
    expect(useInboxStore.getState().threads[0]!.unreadCount).toBe(0);
    expect(useInboxStore.getState().unreadThreads).toBe(0);
  });
});

describe("sending", () => {
  it("shows the message optimistically, then replaces it with the server record (no duplicate when the socket echo arrives)", async () => {
    useInboxStore.setState({ threads: [thread(T1)], messages: { [T1]: [] } });
    const server = msg("s1", ME, "2026-01-01T12:00:00.000Z", { clientMessageId: "will-be-set" });
    mocked.sendMessage.mockImplementation(async (_threadId, _body, clientMessageId) => ({ ...server, clientMessageId: clientMessageId ?? null }));

    const pending = useInboxStore.getState().sendText(T1, "  Merhaba  ");
    expect(useInboxStore.getState().messages[T1]).toHaveLength(1);
    expect(useInboxStore.getState().messages[T1]![0]).toMatchObject({ body: "Merhaba", status: "sending" });
    await pending;

    const clientId = mocked.sendMessage.mock.calls[0]![2]!;
    expect(mocked.sendMessage).toHaveBeenCalledWith(T1, "Merhaba", clientId);
    // Soket yankısı aynı id ile gelir.
    useInboxStore.getState().applyNewMessage({
      threadId: T1,
      message: { ...server, clientMessageId: clientId },
      thread: { id: T1, lastMessageAt: server.createdAt, lastMessagePreview: "Merhaba", unreadCount: 0 },
      unreadThreads: 0,
    });
    const list = useInboxStore.getState().messages[T1]!;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: "s1", status: undefined });
    expect(useInboxStore.getState().threads[0]!.lastMessagePreview).toBe("Merhaba");
  });

  it("ignores empty / whitespace / over-long bodies", async () => {
    useInboxStore.setState({ threads: [thread(T1)], messages: { [T1]: [] } });
    await useInboxStore.getState().sendText(T1, "   ");
    await useInboxStore.getState().sendText(T1, "x".repeat(2001));
    expect(mocked.sendMessage).not.toHaveBeenCalled();
    expect(useInboxStore.getState().messages[T1]).toHaveLength(0);
  });

  it("keeps the text on failure and retries with the SAME clientMessageId", async () => {
    useInboxStore.setState({ threads: [thread(T1)], messages: { [T1]: [] } });
    mocked.sendMessage.mockRejectedValueOnce(new Error("offline"));
    await useInboxStore.getState().sendText(T1, "Bağlantı yok");

    let failed = useInboxStore.getState().messages[T1]![0]!;
    expect(failed).toMatchObject({ body: "Bağlantı yok", status: "failed" });

    mocked.sendMessage.mockImplementationOnce(async (_t, body, clientMessageId) => msg("s9", ME, "2026-01-01T12:00:00.000Z", { body, clientMessageId: clientMessageId ?? null }));
    await useInboxStore.getState().retryMessage(T1, failed.clientMessageId!);

    expect(mocked.sendMessage.mock.calls[1]![2]).toBe(failed.clientMessageId);
    const list = useInboxStore.getState().messages[T1]!;
    expect(list).toHaveLength(1);
    failed = list[0]!;
    expect(failed).toMatchObject({ id: "s9", body: "Bağlantı yok", status: undefined });
  });

  it("can discard a failed message", async () => {
    useInboxStore.setState({ threads: [thread(T1)], messages: { [T1]: [] } });
    mocked.sendMessage.mockRejectedValueOnce(new Error("offline"));
    await useInboxStore.getState().sendText(T1, "Sil beni");
    useInboxStore.getState().discardFailed(T1, useInboxStore.getState().messages[T1]![0]!.clientMessageId!);
    expect(useInboxStore.getState().messages[T1]).toHaveLength(0);
  });
});

describe("opening, pagination, resync, deep link", () => {
  it("opens a thread: loads newest page, then marks read; older pages merge by cursor without duplicates", async () => {
    mocked.listMessages.mockResolvedValueOnce({ messages: [msg("m1", OTHER, "2026-01-01T10:01:00.000Z")], nextCursor: "cur-1" });
    mocked.markThreadRead.mockResolvedValue({ updated: 1, unreadThreads: 0 });
    useInboxStore.setState({ threads: [thread(T1, { unreadCount: 1 })], unreadThreads: 1 });

    await useInboxStore.getState().openThread(thread(T1, { unreadCount: 1 }));
    expect(mocked.markThreadRead).toHaveBeenCalledWith(T1);
    expect(useInboxStore.getState().threads[0]!.unreadCount).toBe(0);
    expect(useInboxStore.getState().unreadThreads).toBe(0);

    mocked.listMessages.mockResolvedValueOnce({ messages: [msg("m0", OTHER, "2026-01-01T10:00:00.000Z"), msg("m1", OTHER, "2026-01-01T10:01:00.000Z")], nextCursor: null });
    await useInboxStore.getState().loadOlderMessages(T1);
    expect(mocked.listMessages).toHaveBeenLastCalledWith(T1, "cur-1");
    expect(useInboxStore.getState().messages[T1]!.map((m) => m.id)).toEqual(["m0", "m1"]);
    expect(useInboxStore.getState().messagesCursor[T1]).toBeNull();

    await useInboxStore.getState().loadOlderMessages(T1);
    expect(mocked.listMessages).toHaveBeenCalledTimes(2);
  });

  it("shows an error state (and allows retry) when the messages fail to load", async () => {
    mocked.listMessages.mockRejectedValueOnce(new Error("boom"));
    await useInboxStore.getState().openThread(thread(T1));
    expect(useInboxStore.getState().messagesStatus[T1]).toBe("error");
    expect(mocked.markThreadRead).not.toHaveBeenCalled();
  });

  it("resync after reconnect reloads the list and the open thread (catches offline messages once)", async () => {
    const missed = msg("m5", OTHER, "2026-01-01T13:00:00.000Z");
    mocked.listThreads.mockResolvedValue({ threads: [thread(T1, { lastMessagePreview: "kaçırılan", unreadCount: 1, lastMessageAt: missed.createdAt })], nextCursor: null });
    mocked.getUnreadThreadCount.mockResolvedValue(1);
    mocked.listMessages.mockResolvedValue({ messages: [missed], nextCursor: null });
    useInboxStore.setState({ threads: [thread(T1)], openThreadId: T1, messages: { [T1]: [msg("m1", OTHER, "2026-01-01T10:00:00.000Z")] } });

    await useInboxStore.getState().resync();
    await useInboxStore.getState().resync();
    const list = useInboxStore.getState().messages[T1]!;
    expect(list.map((m) => m.id)).toEqual(["m1", "m5"]);
    expect(useInboxStore.getState().threads[0]!.lastMessagePreview).toBe("kaçırılan");
  });

  it("loads thread list failure into an error state and recovers on retry", async () => {
    mocked.listThreads.mockRejectedValueOnce(new Error("network"));
    await useInboxStore.getState().loadThreads();
    expect(useInboxStore.getState().threadsStatus).toBe("error");
    mocked.listThreads.mockResolvedValueOnce({ threads: [thread(T1)], nextCursor: null });
    await useInboxStore.getState().loadThreads();
    expect(useInboxStore.getState().threadsStatus).toBe("ready");
  });

  it("only changes an interview invite state after the server confirms", async () => {
    const invite = { inviterId: OTHER, contextType: null, contextId: null, scheduledAt: "2026-02-01T11:00:00.000Z", timeZone: "Europe/Istanbul", location: "", format: "online" as const, status: "pending" as const, alternativeAt: null, respondedAt: null };
    const original = msg("i1", OTHER, "2026-01-01T10:00:00.000Z", { type: "interview_invite", invite });
    useInboxStore.setState({ threads: [thread(T1)], messages: { [T1]: [original] } });

    mocked.respondToInterviewInvite.mockRejectedValueOnce(new Error("409"));
    await expect(useInboxStore.getState().respondToInvite(original, { action: "accept" })).rejects.toThrow();
    expect(useInboxStore.getState().messages[T1]![0]!.invite!.status).toBe("pending");

    mocked.respondToInterviewInvite.mockResolvedValueOnce({ ...original, invite: { ...invite, status: "accepted" } });
    await useInboxStore.getState().respondToInvite(original, { action: "accept" });
    expect(useInboxStore.getState().messages[T1]![0]!.invite!.status).toBe("accepted");
  });

  it("push/deep link: requestOpenThread stores the id; thread link parser accepts only valid ids", () => {
    useInboxStore.getState().requestOpenThread(T2);
    expect(useInboxStore.getState().pendingThreadId).toBe(T2);
    expect(parseThreadLink(buildThreadLink(T1))).toBe(T1);
    expect(parseThreadLink("dentsocia://thread/not-an-id")).toBeNull();
    expect(parseThreadLink("dentsocia://profile/" + T1)).toBeNull();
    expect(parseThreadLink(null)).toBeNull();
  });
});

describe("format helpers", () => {
  it("formats the invite time in the invite's own time zone", () => {
    const text = formatInviteWhen("2026-02-05T11:00:00.000Z", "Europe/Istanbul");
    expect(text).toContain("14:00");
    expect(formatInviteWhen("2026-02-05T11:00:00.000Z", "Not/AZone")).toMatch(/\d{2}:\d{2}/);
  });
  it("builds a local slot date", () => {
    const d = buildSlotDate(new Date(2026, 1, 5), "14:30");
    expect([d.getHours(), d.getMinutes(), d.getDate()]).toEqual([14, 30, 5]);
  });
});
