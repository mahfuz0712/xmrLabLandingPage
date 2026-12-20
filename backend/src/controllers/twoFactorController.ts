import type { RequestHandler } from "express";
import { NexusError, successResponse } from "nexus-backend";
import User from "@/models/userModel";
import { verifyTwoFactorPendingToken } from "@/utils/jwt";
import { generateBackupCode, hashOtpCode } from "@/utils/otp";
import { generateTotpSecret, totpOtpAuthUrl, totpQrDataUrl, verifyTotpCode } from "@/utils/totp";
import { createSessionTokens } from "@/utils/sessionTokens";
import { toPublicUser } from "@/utils/userView";
import { asyncHandler } from "@/utils/asyncHandler";

const BACKUP_CODE_COUNT = 8;

function str(value: unknown, max = 32): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/**
 * Step 1 of enabling 2FA: generates a new secret and returns it (as a QR
 * code and as a manual-entry string) but does NOT turn 2FA on yet -- that
 * only happens once the user proves they can generate a matching code, via
 * POST /2fa/enable. This avoids a user getting locked out by scanning a QR
 * code into the wrong app, or not at all.
 */
export const setup: RequestHandler = asyncHandler(async (req, res) => {
  const secret = generateTotpSecret();
  req.user.twoFactorSecret = secret;
  await req.user.save();

  const otpAuthUrl = totpOtpAuthUrl(req.user.email, secret);
  res.json(
    successResponse({
      secret,
      otpAuthUrl,
      qrDataUrl: await totpQrDataUrl(otpAuthUrl),
    }),
  );
});

interface CodeBody {
  code?: unknown;
}

export const enable: RequestHandler<Record<string, never>, unknown, CodeBody> = asyncHandler(
  async (req, res) => {
    const code = str(req.body?.code, 12);
    const user = await User.findById(req.user._id).select("+twoFactorSecret");
    const secret = user?.twoFactorSecret;
    if (!user || !secret) {
      throw new NexusError("Call POST /api/auth/2fa/setup first", 400);
    }
    if (!verifyTotpCode(code, secret)) {
      throw new NexusError("Incorrect code", 401);
    }

    const backupCodes = Array.from({ length: BACKUP_CODE_COUNT }, () => generateBackupCode());
    user.twoFactorEnabled = true;
    user.twoFactorBackupCodeHashes = backupCodes.map(hashOtpCode);
    await user.save();

    res.json(
      successResponse(
        // Shown exactly once -- store these somewhere safe.
        { backupCodes },
        "Two-factor authentication is now enabled.",
      ),
    );
  },
);

export const disable: RequestHandler<Record<string, never>, unknown, CodeBody> = asyncHandler(
  async (req, res) => {
    const code = str(req.body?.code, 12);
    const user = await User.findById(req.user._id).select("+twoFactorSecret +twoFactorBackupCodeHashes");
    if (!user?.twoFactorEnabled) {
      throw new NexusError("Two-factor authentication isn't enabled", 400);
    }

    const validTotp = verifyTotpCode(code, user.twoFactorSecret || "");
    const validBackup = user.twoFactorBackupCodeHashes.includes(hashOtpCode(code));
    if (!validTotp && !validBackup) {
      throw new NexusError("Incorrect code", 401);
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    user.twoFactorBackupCodeHashes = [];
    await user.save();

    res.json(successResponse(null, "Two-factor authentication is now disabled."));
  },
);

interface VerifyLoginBody {
  pendingToken?: unknown;
  code?: unknown;
}

/**
 * Step 2 of a login on a 2FA-protected account. `pendingToken` comes from
 * the {twoFactorRequired, pendingToken} response of /api/auth/google,
 * /api/auth/xmrid/login, or the #pendingToken= fragment the web OAuth
 * redirect flow uses.
 */
export const verifyLogin: RequestHandler<Record<string, never>, unknown, VerifyLoginBody> = asyncHandler(
  async (req, res) => {
    const pendingToken = str(req.body?.pendingToken, 2000);
    const code = str(req.body?.code, 12);
    if (!pendingToken || !code) {
      throw new NexusError("pendingToken and code are required", 400);
    }

    let sub: string;
    try {
      ({ sub } = verifyTwoFactorPendingToken(pendingToken));
    } catch {
      throw new NexusError("Invalid or expired login attempt", 401);
    }
    const user = await User.findById(sub).select("+twoFactorSecret +twoFactorBackupCodeHashes");
    if (!user || !user.twoFactorEnabled) {
      throw new NexusError("Invalid or expired login attempt", 401);
    }

    const validTotp = verifyTotpCode(code, user.twoFactorSecret || "");
    const backupHash = hashOtpCode(code);
    const backupIndex = user.twoFactorBackupCodeHashes.indexOf(backupHash);

    if (!validTotp && backupIndex === -1) {
      throw new NexusError("Incorrect code", 401);
    }
    if (backupIndex !== -1) {
      // Backup codes are single-use.
      user.twoFactorBackupCodeHashes.splice(backupIndex, 1);
      await user.save();
    }

    const { accessToken, refreshToken } = await createSessionTokens(user, req, res);
    res.json(successResponse({ twoFactorRequired: false, accessToken, refreshToken, user: toPublicUser(user) }));
  },
);
