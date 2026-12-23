import axios from "axios";
import { createApiClient, type RefreshedTokens } from "@dentsocia/api-client";
import { useAuthStore } from "../store/useAuthStore";

// Geliştirmede API, Metro'yu sunan bilgisayarda çalışır: gerçek cihazda "localhost" telefonun kendisidir,
// bu yüzden host Metro'nun script adresinden okunur (simülatörde yine localhost çıkar).
function resolveDevApiBaseUrl(): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const getDevServer = require("react-native/Libraries/Core/Devtools/getDevServer").default as () => { url: string };
  // Jest ortamında dev sunucu adresi yoktur (getDevServer atar) → localhost.
  let host: string | undefined;
  try {
    host = /^https?:\/\/([^:/]+)/.exec(getDevServer().url)?.[1];
  } catch {
    host = undefined;
  }
  return `http://${host ?? "localhost"}:4000`;
}

export const API_BASE_URL = __DEV__ ? resolveDevApiBaseUrl() : "http://localhost:4000";

export interface AuthResponse {
  user: { id: string; email: string; role: string };
  accessToken: string;
  refreshToken: string;
}

async function refreshTokens(refreshToken: string): Promise<RefreshedTokens> {
  const { data } = await axios.post<AuthResponse>(`${API_BASE_URL}/api/v1/auth/refresh`, { refreshToken });
  return { accessToken: data.accessToken, refreshToken: data.refreshToken };
}

export const apiClient = createApiClient({
  baseURL: API_BASE_URL,
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  refreshTokens,
  onTokensRefreshed: ({ accessToken, refreshToken }) => {
    const { user } = useAuthStore.getState();
    if (user) {
      useAuthStore.getState().setSession({ user, accessToken, refreshToken });
    }
  },
  onSessionExpired: () => {
    useAuthStore.getState().clearSession();
  },
});

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/api/v1/auth/login", { email, password });
  return data;
}

export async function register(
  email: string,
  password: string,
  role: string,
  profile: { displayName: string; city?: string; inviteCode?: string },
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/api/v1/auth/register", { email, password, role, ...profile });
  return data;
}

export async function logout(): Promise<void> {
  const { refreshToken } = useAuthStore.getState();
  if (refreshToken) {
    try {
      await apiClient.post("/api/v1/auth/logout", { refreshToken });
    } catch {
      // best-effort server-side revoke — local session is cleared regardless
    }
  }
  useAuthStore.getState().clearSession();
}

// Şifre değiştirme: e-postaya 6 haneli kod gider; kod + yeni şifre ile onaylanır, yeni oturum döner.
export async function requestPasswordChangeCode(): Promise<{ expiresInSeconds: number }> {
  const { data } = await apiClient.post<{ expiresInSeconds: number }>("/api/v1/users/me/password/request-code");
  return data;
}

export async function confirmPasswordChange(code: string, newPassword: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/api/v1/users/me/password/confirm", { code, newPassword });
  return data;
}
