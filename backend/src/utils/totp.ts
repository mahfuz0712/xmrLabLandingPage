import { authenticator } from "otplib";
import QRCode from "qrcode";

const ISSUER = process.env.TOTP_ISSUER || "XMR Lab";

// A little tolerance for clock drift between the server and the user's
// authenticator app (checks the current step plus one step before/after).
authenticator.options = { window: 1 };

export function generateTotpSecret(): string {
  return authenticator.generateSecret();
}

export function totpOtpAuthUrl(email: string, secret: string): string {
  return authenticator.keyuri(email, ISSUER, secret);
}

export function totpQrDataUrl(otpAuthUrl: string): Promise<string> {
  return QRCode.toDataURL(otpAuthUrl);
}

export function verifyTotpCode(code: string, secret: string): boolean {
  if (!code || !secret) return false;
  try {
    return authenticator.verify({ token: code.trim(), secret });
  } catch {
    return false;
  }
}
