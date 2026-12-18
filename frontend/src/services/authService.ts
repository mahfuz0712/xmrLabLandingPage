import privateApi from "@/apis/privateApi";
import publicApi from "@/apis/publicApi";
import type { UserDataType } from "@/types/userDataType";
import type {DeviceDataType, DeviceStatus} from "@/types/deviceDataType";
import { getAccessToken, setAccessToken } from "@/store/authStore";
import type { LoginResult } from "@/types/sessionDataType";
import {apiFetch} from "@/apis/api";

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
      UserDataType,
      "name" | "profilePic" | "address" | "billingAddress" | "country" | "phone" | "recoveryPhone" | "recoveryEmail"
    >
  >,
) {
  return apiFetch<UserDataType>("/api/me", { method: "PUT", body: JSON.stringify(patch) });
}

export function fetchMyDevices() {
  return apiFetch<DeviceDataType[]>("/api/devices");
}

export function addDevice(payload: {
  deviceId: string;
  model: string;
  buildNumber: string;
  bkashTransactionId: string;
}) {
  return apiFetch<DeviceDataType>("/api/devices", { method: "POST", body: JSON.stringify(payload) });
}

export function fetchAllDevices(status?: DeviceStatus) {
  const qs = status ? `?status=${status}` : "";
  return apiFetch<DeviceDataType[]>`/api/admin/devices${qs}`);
}

export function approveDevice(id: string) {
  return apiFetch<DeviceDataType>(`/api/admin/devices/${id}/approve`, { method: "POST" });
}

export function rejectDevice(id: string, reason?: string) {
  return apiFetch<DeviceDataType>(`/api/admin/devices/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason: reason || "" }),
  });
}