export const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

// The bKash "Send Money" number shown on the Add Device form. Not a secret
// (it's shown to every visitor on the page anyway) -- it's an env var purely
// so it can be changed without a code change/redeploy of the source.
export const BKASH_NUMBER = import.meta.env.VITE_BKASH_NUMBER || "";

// --- Access token: kept in memory only, never in localStorage/sessionStorage.
// A script that somehow runs on this page can still read a module-level JS
// variable, same as it could read anything else in the page -- but it can't
// read it from a past, already-closed tab, and it can't read the refresh
// token at all (that's an httpOnly cookie the browser never exposes to JS).
// See backend README.md's "Authentication model" section for the full
// reasoning.
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Only one refresh should ever be in flight at a time -- if several API
// calls 401 at once, they all await this same promise instead of each
// triggering their own (and racing) refresh.
let refreshInFlight: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/refresh`, {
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
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${API_BASE}${path}`, {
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

export type User = {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string;
  profilePic: string;
  address: string;
  billingAddress: string;
  country: string;
  phone: string;
  recoveryPhone: string;
  recoveryEmail: string;
  isAdmin: boolean;
  hasGoogleAccount: boolean;
  xmrId: string | null;
  twoFactorEnabled: boolean;
};

export type DeviceStatus = "pending" | "approved" | "rejected";

export type Device = {
  _id: string;
  deviceId: string;
  model: string;
  buildNumber: string;
  bkashTransactionId: string;
  bkashAmount: number;
  status: DeviceStatus;
  rejectionReason?: string;
  createdAt: string;
  owner?: { _id: string; email: string; name: string } | string;
};

export type AuthSession = {
  twoFactorRequired: false;
  accessToken: string;
  refreshToken?: string;
  user: User;
};

export type LoginResult = AuthSession | { twoFactorRequired: true; pendingToken: string };

export type SessionInfo = {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
};

function applySession(result: LoginResult): LoginResult {
  if (!result.twoFactorRequired) setAccessToken(result.accessToken);
  return result;
}

export async function signInWithGoogle(idToken: string): Promise<LoginResult> {
  const result = await apiFetch<LoginResult>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ idToken }),
  });
  return applySession(result);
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
  return apiFetch<{ xmrId: string; email: string; message: string }>("/api/auth/xmrid/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifySignupOtp(identifier: string, code: string): Promise<LoginResult> {
  const result = await apiFetch<LoginResult>("/api/auth/xmrid/verify-signup", {
    method: "POST",
    body: JSON.stringify({ identifier, code }),
  });
  return applySession(result);
}

export function resendSignupOtp(identifier: string) {
  return apiFetch<{ message: string }>("/api/auth/xmrid/resend-otp", {
    method: "POST",
    body: JSON.stringify({ identifier }),
  });
}

export async function xmrIdLogIn(xmrId: string, password: string): Promise<LoginResult> {
  const result = await apiFetch<LoginResult>("/api/auth/xmrid/login", {
    method: "POST",
    body: JSON.stringify({ xmrId, password }),
  });
  return applySession(result);
}

export function forgotPassword(identifier: string) {
  return apiFetch<{ message: string }>("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ identifier }),
  });
}

export function resetPassword(identifier: string, code: string, newPassword: string) {
  return apiFetch<{ message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ identifier, code, newPassword }),
  });
}

export async function verifyTwoFactorLogin(pendingToken: string, code: string): Promise<LoginResult> {
  const result = await apiFetch<LoginResult>("/api/auth/2fa/verify-login", {
    method: "POST",
    body: JSON.stringify({ pendingToken, code }),
  });
  return applySession(result);
}

export function setupTwoFactor() {
  return apiFetch<{ secret: string; otpAuthUrl: string; qrDataUrl: string }>("/api/auth/2fa/setup", {
    method: "POST",
  });
}

export function enableTwoFactor(code: string) {
  return apiFetch<{ message: string; backupCodes: string[] }>("/api/auth/2fa/enable", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function disableTwoFactor(code: string) {
  return apiFetch<{ message: string }>("/api/auth/2fa/disable", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export async function logOut() {
  try {
    await apiFetch("/api/auth/logout", { method: "POST" });
  } finally {
    setAccessToken(null);
  }
}

export async function logOutAllDevices() {
  try {
    await apiFetch("/api/auth/logout-all", { method: "POST" });
  } finally {
    setAccessToken(null);
  }
}

export function fetchSessions() {
  return apiFetch<SessionInfo[]>("/api/auth/sessions");
}

export function revokeSession(id: string) {
  return apiFetch<{ ok: true }>(`/api/auth/sessions/${id}`, { method: "DELETE" });
}

export function fetchMe() {
  return apiFetch<User>("/api/me");
}

export function updateMe(
  patch: Partial<
    Pick<
      User,
      "name" | "profilePic" | "address" | "billingAddress" | "country" | "phone" | "recoveryPhone" | "recoveryEmail"
    >
  >,
) {
  return apiFetch<User>("/api/me", { method: "PUT", body: JSON.stringify(patch) });
}

export function fetchMyDevices() {
  return apiFetch<Device[]>("/api/devices");
}

export function addDevice(payload: {
  deviceId: string;
  model: string;
  buildNumber: string;
  bkashTransactionId: string;
}) {
  return apiFetch<Device>("/api/devices", { method: "POST", body: JSON.stringify(payload) });
}

export function fetchAllDevices(status?: DeviceStatus) {
  const qs = status ? `?status=${status}` : "";
  return apiFetch<Device[]>(`/api/admin/devices${qs}`);
}

export function approveDevice(id: string) {
  return apiFetch<Device>(`/api/admin/devices/${id}/approve`, { method: "POST" });
}

export function rejectDevice(id: string, reason?: string) {
  return apiFetch<Device>(`/api/admin/devices/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason: reason || "" }),
  });
}
