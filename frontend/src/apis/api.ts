import envCongfig from "@/configs/envConfig"
import {getAccessToken, setAccessToken} from "@/store/authStore";
import { ApiError } from "@/utils/apiError";




let refreshInFlight: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${envCongfig.backendURL}/api/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (!res.ok) {
          setAccessToken(null);
          return false;
        }
        const body = await res.json();
        setAccessToken(body.accessToken || null);
        return Boolean(body.accessToken);
      } catch {
        setAccessToken(null);
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

/**
 * Restores a session on page load using the httpOnly refresh cookie, before
 * any UI that needs to know "is someone signed in" renders. Safe to call
 * even when nobody is signed in (it just resolves false).
 */
export function restoreSession(): Promise<boolean> {
  return tryRefresh();
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  _isRetry = false,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  const accessToken = getAccessToken();
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${envCongfig.backendURL}${path}`, {
    ...options,
    headers,
    // The refresh-token cookie (and, for the OAuth redirect, the Google
    // sign-in state cookie) only works if the browser is allowed to send
    // cookies on this cross-origin request.
    credentials: "include",
  });

  if (res.status === 401 && !_isRetry && path !== "/api/auth/refresh") {
    const refreshed = await tryRefresh();
    if (refreshed) return apiFetch<T>(path, options, true);
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(body?.error || `Request failed (${res.status})`, res.status);
  }
  return body as T;
}








