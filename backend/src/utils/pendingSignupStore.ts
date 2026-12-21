import { redisClient } from "@/configs/redisConfig";

// Matches OTP_TTL_MS's order of magnitude but is a little longer, so a
// pending signup's submitted details are still around to resend against
// even right as its current OTP code expires.
const PENDING_SIGNUP_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface PendingSignup {
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  recoveryPhone: string;
  recoveryEmail: string;
  address: string;
  billingAddress: string;
  country: string;
}

function pendingSignupKey(email: string): string {
  return `pending-signup:${email}`;
}

/**
 * Holds a submitted signup's details in Redis, keyed by email, until its OTP
 * is verified -- no User document (and therefore no account) is created
 * until then. This is what stops an account from ever existing half-made:
 * if the verification email never arrives, or the person never comes back
 * to enter the code, nothing was ever written to MongoDB and the email
 * simply becomes free again once this key expires.
 */
export async function savePendingSignup(email: string, data: PendingSignup): Promise<void> {
  await redisClient.set(pendingSignupKey(email), JSON.stringify(data), { PX: PENDING_SIGNUP_TTL_MS });
}

export async function readPendingSignup(email: string): Promise<PendingSignup | null> {
  const raw = await redisClient.get(pendingSignupKey(email));
  return raw ? (JSON.parse(raw) as PendingSignup) : null;
}

export async function deletePendingSignup(email: string): Promise<void> {
  await redisClient.del(pendingSignupKey(email));
}
