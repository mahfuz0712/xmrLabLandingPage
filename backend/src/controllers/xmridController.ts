import type { RequestHandler } from "express";
import { NexusError, successResponse } from "nexus-backend";
import User from "@/models/userModel";
import type { UserDocument } from "@/types/userDataType";
import { comparePassword, hashPassword, isPasswordStrongEnough } from "@/utils/password";
import { generateXmrId } from "@/utils/otp";
import { sendOtpEmail } from "@/utils/mailer";
import { consumeOtp as consumeOtpRecord, issueOtpBestEffort } from "@/utils/otpStore";
import type { OtpPurpose } from "@/utils/otpStore";
import { revokeAllSessionsForUser } from "@/utils/sessionTokens";
import { completeLogin } from "@/controllers/authController";
import { asyncHandler } from "@/utils/asyncHandler";

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function str(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code: unknown }).code === 11000;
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
  throw new NexusError("Could not generate a unique XMR ID, please try again", 500);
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
 * Consumes the pending OTP for (user, purpose). Throws a NexusError(400) on
 * any failure (none pending, expired, wrong code, too many attempts).
 */
async function consumeOtp(user: UserDocument, purpose: OtpPurpose, code: string) {
  try {
    await consumeOtpRecord(String(user._id), purpose, code);
  } catch (err) {
    throw new NexusError(err instanceof Error ? err.message : "Could not verify code", 400);
  }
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

export const signup: RequestHandler<Record<string, never>, unknown, SignupBody> = asyncHandler(
  async (req, res) => {
    const name = str(req.body?.name, 120);
    const email = str(req.body?.email, 200).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || !email || !password) {
      throw new NexusError("name, email and password are required", 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new NexusError("That doesn't look like a valid email address", 400);
    }
    if (!isPasswordStrongEnough(password)) {
      throw new NexusError("Password must be at least 8 characters", 400);
    }

    const existing = await User.findOne({ email });
    if (existing) {
      throw new NexusError("An account with this email already exists", 409);
    }

    const xmrId = await createUniqueXmrId();
    let user;
    try {
      user = await User.create({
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
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        throw new NexusError("An account with this email already exists.", 409);
      }
      throw err;
    }

    await issueOtp(user, "signup");

    res
      .status(201)
      .json(
        successResponse(
          { xmrId: user.xmrId, email: user.email },
          "A verification code has been emailed to you. Enter it to activate your XMR ID.",
        ),
      );
  },
);

interface IdentifierCodeBody {
  identifier?: unknown;
  code?: unknown;
}

export const verifySignup: RequestHandler<Record<string, never>, unknown, IdentifierCodeBody> = asyncHandler(
  async (req, res) => {
    const identifier = str(req.body?.identifier, 200);
    const code = str(req.body?.code, 12);
    if (!identifier || !code) {
      throw new NexusError("identifier and code are required", 400);
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) throw new NexusError("Account not found", 404);
    if (user.emailVerified) throw new NexusError("This account is already verified", 400);

    await consumeOtp(user, "signup", code);
    user.emailVerified = true;
    await user.save();

    const result = await completeLogin(user, req, res);
    res.json(successResponse(result));
  },
);

interface IdentifierBody {
  identifier?: unknown;
}

export const resendSignupOtp: RequestHandler<Record<string, never>, unknown, IdentifierBody> = asyncHandler(
  async (req, res) => {
    const identifier = str(req.body?.identifier, 200);
    const user = identifier ? await findUserByIdentifier(identifier) : null;
    // Always respond the same way whether or not the account exists, so this
    // endpoint can't be used to check which emails/XMR IDs are registered.
    if (user && !user.emailVerified) {
      await issueOtp(user, "signup");
    }
    res.json(
      successResponse(null, "If that account exists and isn't verified yet, a new code has been emailed."),
    );
  },
);

interface LoginBody {
  xmrId?: unknown;
  password?: unknown;
}

export const login: RequestHandler<Record<string, never>, unknown, LoginBody> = asyncHandler(
  async (req, res) => {
    const identifier = str(req.body?.xmrId, 200);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!identifier || !password) {
      throw new NexusError("XMR ID (or email) and password are required", 400);
    }

    const value = identifier.trim();
    const user = await User.findOne({
      $or: [{ email: value.toLowerCase() }, { xmrId: value.toUpperCase() }],
    }).select("+passwordHash");
    const passwordHash = user?.passwordHash;
    if (!user || !passwordHash || !(await comparePassword(password, passwordHash))) {
      throw new NexusError("Incorrect XMR ID/email or password", 401);
    }
    if (!user.emailVerified) {
      await issueOtp(user, "signup");
      throw new NexusError("Your email isn't verified yet. We've emailed you a new verification code.", 403, {
        requiresVerification: true,
        xmrId: user.xmrId,
      });
    }

    const result = await completeLogin(user, req, res);
    res.json(successResponse(result));
  },
);

export const forgotPassword: RequestHandler<Record<string, never>, unknown, IdentifierBody> = asyncHandler(
  async (req, res) => {
    const identifier = str(req.body?.identifier, 200);
    const user = identifier ? await findUserByIdentifier(identifier) : null;
    // Only XMR ID accounts (which have a password) can reset a password this
    // way; a Google-only account simply signs in with Google again.
    if (user && user.passwordHash) {
      await issueOtp(user, "reset_password");
    }
    res.json(
      successResponse(
        null,
        "If that account exists, a password reset code has been emailed to its recovery address. " +
          "(Phone/SMS delivery isn't available yet -- email only, for now.)",
      ),
    );
  },
);

interface ResetPasswordBody {
  identifier?: unknown;
  code?: unknown;
  newPassword?: unknown;
}

export const resetPassword: RequestHandler<Record<string, never>, unknown, ResetPasswordBody> = asyncHandler(
  async (req, res) => {
    const identifier = str(req.body?.identifier, 200);
    const code = str(req.body?.code, 12);
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!identifier || !code || !newPassword) {
      throw new NexusError("identifier, code and newPassword are required", 400);
    }
    if (!isPasswordStrongEnough(newPassword)) {
      throw new NexusError("Password must be at least 8 characters", 400);
    }

    const user = await findUserByIdentifier(identifier);
    if (!user || !user.passwordHash) {
      throw new NexusError("Incorrect code", 400); // don't reveal account existence
    }

    await consumeOtp(user, "reset_password", code);
    user.passwordHash = await hashPassword(newPassword);
    await user.save();
    // A password reset is a strong signal the old password may have leaked
    // -- sign every device out so a new password is required everywhere.
    await revokeAllSessionsForUser(String(user._id));

    res.json(successResponse(null, "Password updated. Please sign in again."));
  },
);
