import { Router } from "express";
import type { RequestHandler } from "express";
import User from "@/models/User.js";
import type { UserDocument } from "@/models/User.js";
import { comparePassword, hashPassword, isPasswordStrongEnough } from "@/utils/password.js";
import { generateXmrId } from "@/utils/otp.js";
import { sendOtpEmail } from "@/utils/mailer.js";
import { consumeOtp as consumeOtpRecord, issueOtpBestEffort } from "@/utils/otpStore.js";
import type { OtpPurpose } from "@/utils/otpStore.js";
import { revokeAllSessionsForUser } from "@/utils/sessionTokens.js";
import { completeLogin } from "@/routes/auth.js";

const router = Router();

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function str(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function findUserByIdentifier(identifier: string): Promise<UserDocument | null> {
  const value = identifier.trim();
  if (!value) return null;
  return User.findOne({
    $or: [{ email: value.toLowerCase() }, { xmrId: value.toUpperCase() }],
  });
}

async function createUniqueXmrId(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateXmrId();
    // eslint-disable-next-line no-await-in-loop
    const existing = await User.findOne({ xmrId: candidate });
    if (!existing) return candidate;
  }
  throw new Error("Could not generate a unique XMR ID, please try again");
}

/**
 * Issues a fresh OTP (stored in Redis, see @/utils/otpStore.ts) and emails
 * it. Stays completely silent -- no email sent, no error thrown -- if a
 * code for this (user, purpose) was already sent within the resend
 * cooldown window, so every caller below can keep responding with the same
 * generic message regardless of whether a new code actually went out.
 */
async function issueOtp(user: UserDocument, purpose: OtpPurpose) {
  const code = await issueOtpBestEffort(String(user._id), purpose);
  if (!code) return;

  const to = purpose === "reset_password" ? user.recoveryEmail || user.email : user.email;
  await sendOtpEmail(to, code, purpose);
}

/**
 * Consumes the pending OTP for (user, purpose). Throws a human-readable
 * message on any failure (none pending, expired, wrong code, too many
 * attempts) -- callers just need to turn that into a 400 response.
 */
async function consumeOtp(user: UserDocument, purpose: OtpPurpose, code: string) {
  await consumeOtpRecord(String(user._id), purpose, code);
}

interface SignupBody {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  phone?: unknown;
  recoveryPhone?: unknown;
  recoveryEmail?: unknown;
  homeAddress?: unknown;
  country?: unknown;
  billingAddress?: unknown;
}

const signup: RequestHandler<Record<string, never>, unknown, SignupBody> = async (req, res) => {
  try {
    const name = str(req.body?.name, 120);
    const email = str(req.body?.email, 200).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email and password are required" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "That doesn't look like a valid email address" });
    }
    if (!isPasswordStrongEnough(password)) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        error: "An account with this email already exists. Sign in instead, or use Forgot password.",
      });
    }

    const xmrId = await createUniqueXmrId();
    const user = await User.create({
      xmrId,
      email,
      emailVerified: false,
      passwordHash: await hashPassword(password),
      name,
      phone: str(req.body?.phone, 40),
      recoveryPhone: str(req.body?.recoveryPhone, 40),
      recoveryEmail: str(req.body?.recoveryEmail, 200).toLowerCase(),
      address: str(req.body?.homeAddress, 500),
      billingAddress: str(req.body?.billingAddress, 500),
      country: str(req.body?.country, 120),
      isAdmin: adminEmails().includes(email),
    });

    await issueOtp(user, "signup");

    res.status(201).json({
      xmrId: user.xmrId,
      email: user.email,
      message: "A verification code has been emailed to you. Enter it to activate your XMR ID.",
    });
  } catch (err) {
    if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    res.status(500).json({ error: err instanceof Error ? err.message : "Could not sign up" });
  }
};
router.post("/xmrid/signup", signup);

interface IdentifierCodeBody {
  identifier?: unknown;
  code?: unknown;
}

const verifySignup: RequestHandler<Record<string, never>, unknown, IdentifierCodeBody> = async (
  req,
  res,
) => {
  try {
    const identifier = str(req.body?.identifier, 200);
    const code = str(req.body?.code, 12);
    if (!identifier || !code) {
      return res.status(400).json({ error: "identifier and code are required" });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) return res.status(404).json({ error: "Account not found" });
    if (user.emailVerified) return res.status(400).json({ error: "This account is already verified" });

    await consumeOtp(user, "signup", code);
    user.emailVerified = true;
    await user.save();

    res.json(await completeLogin(user, req, res));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Could not verify code" });
  }
};
router.post("/xmrid/verify-signup", verifySignup);

interface IdentifierBody {
  identifier?: unknown;
}

const resendSignupOtp: RequestHandler<Record<string, never>, unknown, IdentifierBody> = async (
  req,
  res,
) => {
  const identifier = str(req.body?.identifier, 200);
  const user = identifier ? await findUserByIdentifier(identifier) : null;
  // Always respond the same way whether or not the account exists, so this
  // endpoint can't be used to check which emails/XMR IDs are registered.
  if (user && !user.emailVerified) {
    await issueOtp(user, "signup");
  }
  res.json({ message: "If that account exists and isn't verified yet, a new code has been emailed." });
};
router.post("/xmrid/resend-otp", resendSignupOtp);

interface LoginBody {
  xmrId?: unknown;
  password?: unknown;
}

const login: RequestHandler<Record<string, never>, unknown, LoginBody> = async (req, res) => {
  try {
    const identifier = str(req.body?.xmrId, 200);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!identifier || !password) {
      return res.status(400).json({ error: "XMR ID (or email) and password are required" });
    }

    const value = identifier.trim();
    const user = await User.findOne({
      $or: [{ email: value.toLowerCase() }, { xmrId: value.toUpperCase() }],
    }).select("+passwordHash");
    const passwordHash = user?.passwordHash;
    if (!user || !passwordHash) {
      return res.status(401).json({ error: "Incorrect XMR ID/email or password" });
    }
    if (!(await comparePassword(password, passwordHash))) {
      return res.status(401).json({ error: "Incorrect XMR ID/email or password" });
    }
    if (!user.emailVerified) {
      await issueOtp(user, "signup");
      return res.status(403).json({
        error: "Your email isn't verified yet. We've emailed you a new verification code.",
        requiresVerification: true,
        xmrId: user.xmrId,
      });
    }

    res.json(await completeLogin(user, req, res));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Could not sign in" });
  }
};
router.post("/xmrid/login", login);

const forgotPassword: RequestHandler<Record<string, never>, unknown, IdentifierBody> = async (
  req,
  res,
) => {
  const identifier = str(req.body?.identifier, 200);
  const user = identifier ? await findUserByIdentifier(identifier) : null;
  // Only XMR ID accounts (which have a password) can reset a password this
  // way; a Google-only account simply signs in with Google again.
  if (user && user.passwordHash) {
    await issueOtp(user, "reset_password");
  }
  res.json({
    message:
      "If that account exists, a password reset code has been emailed to its recovery address. " +
      "(Phone/SMS delivery isn't available yet -- email only, for now.)",
  });
};
router.post("/forgot-password", forgotPassword);

interface ResetPasswordBody {
  identifier?: unknown;
  code?: unknown;
  newPassword?: unknown;
}

const resetPassword: RequestHandler<Record<string, never>, unknown, ResetPasswordBody> = async (
  req,
  res,
) => {
  try {
    const identifier = str(req.body?.identifier, 200);
    const code = str(req.body?.code, 12);
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!identifier || !code || !newPassword) {
      return res.status(400).json({ error: "identifier, code and newPassword are required" });
    }
    if (!isPasswordStrongEnough(newPassword)) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user || !user.passwordHash) {
      return res.status(400).json({ error: "Incorrect code" }); // don't reveal account existence
    }

    await consumeOtp(user, "reset_password", code);
    user.passwordHash = await hashPassword(newPassword);
    await user.save();
    // A password reset is a strong signal the old password may have leaked
    // -- sign every device out so a new password is required everywhere.
    await revokeAllSessionsForUser(String(user._id));

    res.json({ message: "Password updated. Please sign in again." });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Could not reset password" });
  }
};
router.post("/reset-password", resetPassword);

export default router;
