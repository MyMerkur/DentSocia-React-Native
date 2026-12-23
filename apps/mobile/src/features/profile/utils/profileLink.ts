// Profil bağlantısı yalnızca kullanıcı kimliğini taşır (CV/kişisel veri URL'ye girmez).
// Şema `dentsocia://` Info.plist'te kayıtlıdır; uygulama kuruluysa kamera taramasıyla açılır.
const PROFILE_PREFIX = "dentsocia://profile/";

export function buildProfileLink(userId: string): string {
  return `${PROFILE_PREFIX}${userId}`;
}

export function parseProfileLink(url: string | null | undefined): string | null {
  if (!url || !url.startsWith(PROFILE_PREFIX)) return null;
  const id = url.slice(PROFILE_PREFIX.length).split(/[?#/]/)[0] ?? "";
  return /^[a-f0-9]{24}$/i.test(id) ? id : null;
}
