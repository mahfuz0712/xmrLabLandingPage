import privateApi from "@/apis/privateApi";
import publicApi from "@/apis/publicApi";
import { withAccessTokenRetry } from "@/apis/authRetry";
import type { UserDataType } from "@/types/userDataType";
import type { DeviceDataType, DeviceStatus } from "@/types/deviceDataType";
import { setAccessToken, clearAccessToken } from "@/store/authStore";
import type { LoginResult, SessionInfo } from "@/types/sessionDataType";

function applySession(result: LoginResult): LoginResult {
  if (!result.twoFactorRequired) setAccessToken(result.accessToken);
  return result;
}

// ---- Public endpoints (no access token required) --------------------------

/**
 * Restores a session on page load using the httpOnly refresh cookie, before
 * any UI that needs to know "is someone signed in" renders. Safe to call
 * even when nobody is signed in (it just resolves false).
 */
export async function restoreSession(): Promise<boolean> {
  try {
    const response = await publicApi.post<{ accessToken?: string }>("/auth/refresh");
    const accessToken = response.data.data?.accessToken;
    if (accessToken) {
      setAccessToken(accessToken);
      return true;
    }
    clearAccessToken();
    return false;
  } catch {
    clearAccessToken();
    return false;
  }
}

export async function signInWithGoogle(idToken: string): Promise<LoginResult> {
  const response = await publicApi.post<LoginResult>("/auth/google", { idToken });
  return applySession(response.data.data);
}

export async function xmrIdSignUp(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  recoveryPhone?: string;
  recoveryEmail?: string;
  homeAddress?: string;
  country?: string;
  billingAddress?: string;
}) {
  // No account exists yet at this point -- it's only created once the OTP
  // below is verified -- so the backend has no xmrId to hand back here.
  const response = await publicApi.post<{ email: string }>("/auth/xmrid/signup", payload);
  return response.data.data;
}

export async function verifySignupOtp(identifier: string, code: string): Promise<LoginResult> {
  const response = await publicApi.post<LoginResult>("/auth/xmrid/verify-signup", { identifier, code });
  return applySession(response.data.data);
}

export async function resendSignupOtp(identifier: string) {
  const response = await publicApi.post<null>("/auth/xmrid/resend-otp", { identifier });
  return { message: response.data.message ?? "" };
}

export async function xmrIdLogIn(xmrId: string, password: string): Promise<LoginResult> {
  const response = await publicApi.post<LoginResult>("/auth/xmrid/login", { xmrId, password });
  return applySession(response.data.data);
}

export async function forgotPassword(identifier: string) {
  const response = await publicApi.post<null>("/auth/forgot-password", { identifier });
  return { message: response.data.message ?? "" };
}

export async function resetPassword(identifier: string, code: string, newPassword: string) {
  const response = await publicApi.post<null>("/auth/reset-password", { identifier, code, newPassword });
  return response.data.message;
}

export async function verifyTwoFactorLogin(pendingToken: string, code: string): Promise<LoginResult> {
  const response = await publicApi.post<LoginResult>("/auth/2fa/verify-login", { pendingToken, code });
  return applySession(response.data.data);
}

// logout doesn't require an access token -- the refresh-token cookie is
// what identifies the session being revoked -- so it goes through publicApi
// rather than the private instance's 401-refresh-retry dance.
export async function logOut() {
  try {
    await publicApi.post("/auth/logout");
  } finally {
    clearAccessToken();
  }
}

// ---- Private endpoints (require the Bearer access token) -------------------

export async function logOutAllDevices() {
  try {
    await withAccessTokenRetry(() => privateApi.post("/auth/logout-all"));
  } finally {
    clearAccessToken();
  }
}

export async function fetchSessions() {
  const response = await withAccessTokenRetry(() => privateApi.get<SessionInfo[]>("/auth/sessions"));
  return response.data.data;
}

export async function revokeSession(id: string) {
  await withAccessTokenRetry(() => privateApi.delete<{ ok: true }>(`/auth/sessions/${id}`));
}

export async function setupTwoFactor() {
  const response = await withAccessTokenRetry(() =>
    privateApi.post<{ secret: string; otpAuthUrl: string; qrDataUrl: string }>("/auth/2fa/setup"),
  );
  return response.data.data;
}

export async function enableTwoFactor(code: string) {
  const response = await withAccessTokenRetry(() =>
    privateApi.post<{ backupCodes: string[] }>("/auth/2fa/enable", { code }),
  );
  return response.data.data;
}

export async function disableTwoFactor(code: string) {
  await withAccessTokenRetry(() => privateApi.post("/auth/2fa/disable", { code }));
}

export async function fetchMe() {
  const response = await withAccessTokenRetry(() => privateApi.get<UserDataType>("/me"));
  return response.data.data;
}

export async function updateMe(
  patch: Partial<
    Pick<
      UserDataType,
      "name" | "profilePic" | "address" | "billingAddress" | "country" | "phone" | "recoveryPhone" | "recoveryEmail"
    >
  >,
) {
  const response = await withAccessTokenRetry(() => privateApi.put<UserDataType>("/me", patch));
  return response.data.data;
}

export async function fetchMyDevices() {
  const response = await withAccessTokenRetry(() => privateApi.get<DeviceDataType[]>("/devices"));
  return response.data.data;
}

export async function addDevice(payload: {
  deviceId: string;
  model: string;
  buildNumber: string;
  bkashTransactionId: string;
}) {
  const response = await withAccessTokenRetry(() => privateApi.post<DeviceDataType>("/devices", payload));
  return response.data.data;
}

export async function fetchAllDevices(status?: DeviceStatus) {
  const response = await withAccessTokenRetry(() =>
    privateApi.get<DeviceDataType[]>("/admin/devices", { params: status ? { status } : undefined }),
  );
  return response.data.data;
}

export async function approveDevice(id: string) {
  const response = await withAccessTokenRetry(() =>
    privateApi.post<DeviceDataType>(`/admin/devices/${id}/approve`),
  );
  return response.data.data;
}

export async function rejectDevice(id: string, reason?: string) {
  const response = await withAccessTokenRetry(() =>
    privateApi.post<DeviceDataType>(`/admin/devices/${id}/reject`, { reason: reason || "" }),
  );
  return response.data.data;
}
