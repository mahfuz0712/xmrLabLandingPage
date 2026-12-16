import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Minimal server-side password policy. The frontend should enforce the same
 * rule (and explain it) before ever calling the API, but the API never
 * trusts the client alone.
 */
export function isPasswordStrongEnough(password: string): boolean {
  return typeof password === "string" && password.length >= 8 && password.length <= 200;
}
