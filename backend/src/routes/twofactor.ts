import { Router } from "express";
import type { RequestHandler } from "express";
import User from "@/models/User.js";
import { requireAuth } from "@/middlewares/authMiddleware.js";
import { verifyTwoFactorPendingToken } from "@/utils/jwt.js";
import { generateBackupCode, hashOtpCode } from "@/utils/otp.js";
import { generateTotpSecret, totpOtpAuthUrl, totpQrDataUrl, verifyTotpCode } from "@/utils/totp.js";
import { createSessionTokens } from "@/utils/sessionTokens.js";
import { toPublicUser } from "@/utils/userView.js";

const router = Router();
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
const setup: RequestHandler = async (req, res) => {
  const secret = generateTotpSecret();
  req.user.twoFactorSecret = secret;
  await req.user.save();

  const otpAuthUrl = totpOtpAuthUrl(req.user.email, secret);
  res.json({
    secret,
    otpAuthUrl,
    qrDataUrl: await totpQrDataUrl(otpAuthUrl),
  });
};
router.post("/2fa/setup", requireAuth, setup);

interface CodeBody {
  code?: unknown;
}

const enable: RequestHandler<Record<string, never>, unknown, CodeBody> = async (req, res) => {
  const code = str(req.body?.code, 12);
  const user = await User.findById(req.user._id).select("+twoFactorSecret");
  const secret = user?.twoFactorSecret;
  if (!user || !secret) {
    return res.status(400).json({ error: "Call POST /api/auth/2fa/setup first" });
  }
  if (!verifyTotpCode(code, secret)) {
    return res.status(401).json({ error: "Incorrect code" });
  }

  const backupCodes = Array.from({ length: BACKUP_CODE_COUNT }, () => generateBackupCode());
  user.twoFactorEnabled = true;
  user.twoFactorBackupCodeHashes = backupCodes.map(hashOtpCode);
  await user.save();

  res.json({
    message: "Two-factor authentication is now enabled.",
    // Shown exactly once -- store these somewhere safe.
    backupCodes,
  });
};
router.post("/2fa/enable", requireAuth, enable);

const disable: RequestHandler<Record<string, never>, unknown, CodeBody> = async (req, res) => {
  const code = str(req.body?.code, 12);
  const user = await User.findById(req.user._id).select("+twoFactorSecret +twoFactorBackupCodeHashes");
  if (!user?.twoFactorEnabled) {
    return res.status(400).json({ error: "Two-factor authentication isn't enabled" });
  }

  const validTotp = verifyTotpCode(code, user.twoFactorSecret || "");
  const validBackup = user.twoFactorBackupCodeHashes.includes(hashOtpCode(code));
  if (!validTotp && !validBackup) {
    return res.status(401).json({ error: "Incorrect code" });
  }

  user.twoFactorEnabled = false;
  user.twoFactorSecret = undefined;
  user.twoFactorBackupCodeHashes = [];
  await user.save();

  res.json({ message: "Two-factor authentication is now disabled." });
};
router.post("/2fa/disable", requireAuth, disable);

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
const verifyLogin: RequestHandler<Record<string, never>, unknown, VerifyLoginBody> = async (
  req,
  res,
) => {
  try {
    const pendingToken = str(req.body?.pendingToken, 2000);
    const code = str(req.body?.code, 12);
    if (!pendingToken || !code) {
      return res.status(400).json({ error: "pendingToken and code are required" });
    }

    const { sub } = verifyTwoFactorPendingToken(pendingToken);
    const user = await User.findById(sub).select("+twoFactorSecret +twoFactorBackupCodeHashes");
    if (!user || !user.twoFactorEnabled) {
      return res.status(401).json({ error: "Invalid or expired login attempt" });
    }

    const validTotp = verifyTotpCode(code, user.twoFactorSecret || "");
    const backupHash = hashOtpCode(code);
    const backupIndex = user.twoFactorBackupCodeHashes.indexOf(backupHash);

    if (!validTotp && backupIndex === -1) {
      return res.status(401).json({ error: "Incorrect code" });
    }
    if (backupIndex !== -1) {
      // Backup codes are single-use.
      user.twoFactorBackupCodeHashes.splice(backupIndex, 1);
      await user.save();
    }

    const { accessToken, refreshToken } = await createSessionTokens(user, req, res);
    res.json({ twoFactorRequired: false, accessToken, refreshToken, user: toPublicUser(user) });
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : "Invalid or expired login attempt" });
  }
};
router.post("/2fa/verify-login", verifyLogin);

export default router;
