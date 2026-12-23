import { isNexusStatus } from "nexus-frontend";
import publicApi from "@/apis/publicApi";
import { clearAccessToken, setAccessToken } from "@/store/authStore";

let refreshInFlight: Promise<boolean> | null = null;

// Share refresh requests across startup restoration and concurrent 401s.
export function refreshAccessToken(): Promise<boolean> {
  if (!refreshInFlight) {
    const request = (async () => {
      try {
        const response = await publicApi.post<{ accessToken?: string }>("/auth/refresh");
        const accessToken = response.data.data?.accessToken;
        if (!accessToken) {
          clearAccessToken();
          return false;
        }
        setAccessToken(accessToken);
        return true;
      } catch {
        clearAccessToken();
        return false;
      }
    })();
    refreshInFlight = request.finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/**
 * Runs a privateApi call and, if it fails with a 401 (expired access
 * token), refreshes the session via the httpOnly refresh cookie and retries
 * it exactly once.
 */
export async function withAccessTokenRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (!isNexusStatus(err, 401)) throw err;

    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      clearAccessToken();
      throw err;
    }
    return fn();
  }
}
