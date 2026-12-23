// dentsocia://thread/<id> — bildirim/derin bağlantı ile belirli bir sohbeti açar. Yalnızca sohbet kimliği taşır (mesaj içeriği yok).
const THREAD_PREFIX = "dentsocia://thread/";

export function buildThreadLink(threadId: string): string {
  return `${THREAD_PREFIX}${threadId}`;
}

export function parseThreadLink(url: string | null | undefined): string | null {
  if (!url || !url.startsWith(THREAD_PREFIX)) return null;
  const id = url.slice(THREAD_PREFIX.length).split(/[?#/]/)[0] ?? "";
  return /^[a-f0-9]{24}$/i.test(id) ? id : null;
}
