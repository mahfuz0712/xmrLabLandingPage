import type { HydratedDocument } from "mongoose";

export interface UserRecord {
  // Google Sign-In accounts have this; XMR ID accounts don't.
  googleId?: string;
  // XMR ID accounts have this (auto-generated at signup, e.g. "XMR-4821093");
  // Google-only accounts don't.
  xmrId?: string;
  passwordHash?: string;

  email: string;
  // True immediately for Google accounts (Google already verified the
  // email). False for a freshly-signed-up XMR ID account until the signup
  // OTP email is confirmed.
  emailVerified: boolean;

  name: string;
  profilePic: string;

  // "address" is kept (not renamed) so existing code/data keeps working --
  // it is the user's home address. billingAddress is the new, separate field.
  address: string;
  billingAddress: string;
  country: string;

  phone: string;
  recoveryPhone: string;
  recoveryEmail: string;

  isAdmin: boolean;

  // TOTP two-factor authentication (e.g. Google Authenticator / Authy).
  twoFactorEnabled: boolean;
  // Base32 TOTP secret. Only meaningful once twoFactorEnabled is true (or
  // while a setup is pending confirmation) -- never returned to clients.
  twoFactorSecret?: string;
  // One-way hashes of single-use backup codes (shown to the user once,
  // at enable time).
  twoFactorBackupCodeHashes: string[];
}

export type UserDocument = HydratedDocument<UserRecord>;