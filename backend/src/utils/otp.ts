import { createHash, randomBytes, randomInt } from "node:crypto";

export const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const OTP_MAX_ATTEMPTS = 5;
// Minimum wait, in seconds, between two OTP sends for the same
// (user, purpose) pair -- stops someone from hammering the resend/forgot-
// password/login-reissue endpoints into spamming a mailbox.
export const OTP_RESEND_COOLDOWN_SECONDS = 45;

export function generateOtpCode(): string {
  // 6-digit, zero-padded, never starting with a leading space issue.
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtpCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

/**
 * Generates a friendly, unique-looking account identifier for XMR ID
 * accounts, e.g. "XMR-4821093". Uniqueness is still enforced by the
 * database's unique index -- callers should retry on a duplicate-key error.
 */
export function generateXmrId(): string {
  const digits = randomInt(1_000_000, 9_999_999);
  return `XMR-${digits}`;
}

export function generateBackupCode(): string {
  // 10 hex chars, grouped for readability, e.g. "4F2A-9B13-C0"
  const raw = randomBytes(5).toString("hex").toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}
