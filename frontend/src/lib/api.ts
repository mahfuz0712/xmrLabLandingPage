export const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

// The bKash "Send Money" number shown on the Add Device form. Not a secret
// (it's shown to every visitor on the page anyway) -- it's an env var purely
// so it can be changed without a code change/redeploy of the source.
export const BKASH_NUMBER = import.meta.env.VITE_BKASH_NUMBER || "";

const TOKEN_KEY = "xmrlab_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(body?.error || `Request failed (${res.status})`, res.status);
  }
  return body as T;
}

export type User = {
  id: string;
  email: string;
  name: string;
  profilePic: string;
  address: string;
  country: string;
  isAdmin: boolean;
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

export function signInWithGoogle(idToken: string) {
  return apiFetch<{ token: string; user: User }>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ idToken }),
  });
}

export function fetchMe() {
  return apiFetch<User>("/api/me");
}

export function updateMe(patch: Partial<Pick<User, "name" | "profilePic" | "address" | "country">>) {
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
