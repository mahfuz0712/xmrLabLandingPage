import { isNexusStatus } from "nexus-frontend";
import publicApi from "@/apis/publicApi";
import { clearAccessToken, setAccessToken } from "@/store/authStore";

let refreshInFlight: Promise<boolean> | null = null;

// Shared by every concurrent 401 so a burst of private calls only ever
// triggers one /auth/refresh request, not one per call.
function tryRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await publicApi.post<{ accessToken?: string }>("/auth/refresh");
        const accessToken = response.data.data?.accessToken;
        if (!accessToken) return false;
        setAccessToken(accessToken);
        return true;
      } catch {
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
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

    const refreshed = await tryRefresh();
    if (!refreshed) {
      clearAccessToken();
      throw err;
    }
    return fn();
  }
}
