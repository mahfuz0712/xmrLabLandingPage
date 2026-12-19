import { redisClient } from "@/configs/redisConfig.js";
import {
  generateOtpCode,
  hashOtpCode,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MS,
} from "@/utils/otp.js";

export type OtpPurpose = "signup" | "reset_password";

interface OtpRecord {
  codeHash: string;
  attempts: number;
}

function otpKey(userId: string, purpose: OtpPurpose): string {
  return `otp:${purpose}:${userId}`;
}

function cooldownKey(userId: string, purpose: OtpPurpose): string {
  return `otp-cooldown:${purpose}:${userId}`;
}

/**
 * Thrown by issueOtp when a code for the same (userId, purpose) was already
 * sent too recently. Call sites that must not reveal account existence
 * (resend-otp, forgot-password, login's auto-reissue) should swallow this
 * silently via issueOtpBestEffort instead of letting it surface.
 */
export class OtpCooldownError extends Error {
  constructor() {
    super(`Please wait ${OTP_RESEND_COOLDOWN_SECONDS}s before requesting another code.`);
    this.name = "OtpCooldownError";
  }
}

/**
 * Generates a fresh OTP code for (userId, purpose), stores it in Redis
 * (replacing any earlier pending code for the same purpose) and returns it
 * for the caller to email. Throws OtpCooldownError, without touching the
 * stored code, if one was already issued within the cooldown window.
 */
export async function issueOtp(userId: string, purpose: OtpPurpose): Promise<string> {
  const acquired = await redisClient.set(cooldownKey(userId, purpose), "1", {
    EX: OTP_RESEND_COOLDOWN_SECONDS,
    NX: true,
  });
  if (!acquired) throw new OtpCooldownError();

  const code = generateOtpCode();
  const record: OtpRecord = { codeHash: hashOtpCode(code), attempts: 0 };
  await redisClient.set(otpKey(userId, purpose), JSON.stringify(record), { PX: OTP_TTL_MS });
  return code;
}

/**
 * Same as issueOtp, but swallows OtpCooldownError and returns null instead
 * of throwing -- for call sites that must respond identically whether or
 * not a new code was actually sent.
 */
export async function issueOtpBestEffort(userId: string, purpose: OtpPurpose): Promise<string | null> {
  try {
    return await issueOtp(userId, purpose);
  } catch (err) {
    if (err instanceof OtpCooldownError) return null;
    throw err;
  }
}

/**
 * Verifies `code` against the stored OTP for (userId, purpose). Throws a
 * human-readable message on any failure (none pending, wrong code, too many
 * attempts) -- callers just need to turn that into a 400 response. On
 * success the stored code is deleted so it can't be reused.
 */
export async function consumeOtp(userId: string, purpose: OtpPurpose, code: string): Promise<void> {
  const key = otpKey(userId, purpose);
  const raw = await redisClient.get(key);
  if (!raw) throw new Error("No verification code is pending. Request a new one.");

  const record = JSON.parse(raw) as OtpRecord;
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await redisClient.del(key);
    throw new Error("Too many incorrect attempts. Request a new code.");
  }

  if (record.codeHash !== hashOtpCode(code)) {
    record.attempts += 1;
    await redisClient.set(key, JSON.stringify(record), { PX: OTP_TTL_MS });
    throw new Error("Incorrect code.");
  }

  await redisClient.del(key);
}
