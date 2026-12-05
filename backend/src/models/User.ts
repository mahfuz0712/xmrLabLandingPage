import { model, Schema } from "mongoose";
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

const userSchema = new Schema<UserRecord>(
  {
    googleId: { type: String, unique: true, sparse: true, index: true },
    xmrId: { type: String, unique: true, sparse: true, index: true },
    passwordHash: { type: String, select: false },

    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, default: false },

    name: { type: String, default: "" },
    profilePic: { type: String, default: "" },

    address: { type: String, default: "" },
    billingAddress: { type: String, default: "" },
    country: { type: String, default: "" },

    phone: { type: String, default: "" },
    recoveryPhone: { type: String, default: "" },
    recoveryEmail: { type: String, default: "", lowercase: true, trim: true },

    isAdmin: { type: Boolean, default: false },

    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: undefined, select: false },
    twoFactorBackupCodeHashes: { type: [String], default: [], select: false },
  },
  { timestamps: true },
);

export default model<UserRecord>("User", userSchema);
