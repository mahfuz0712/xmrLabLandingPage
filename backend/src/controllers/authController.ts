import type { Request, Response } from "express";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { NexusError, successResponse } from "nexus-backend";
import User from "@/models/userModel";
import type { UserDocument } from "@/types/userDataType";
import { verifyGoogleIdToken, type GoogleUserInfo } from "@/utils/googleAuth";
import { signTwoFactorPendingToken } from "@/utils/jwt";
import { toPublicUser } from "@/utils/userView";
import {
  clearRefreshCookie,
  createSessionTokens,
  listActiveSessions,
  readRefreshToken,
  revokeAllSessionsForUser,
  revokeSessionById,
  revokeSessionByToken,
  rotateSessionTokens,
  hashRefreshToken,
} from "@/utils/sessionTokens";
import { getCookie } from "@/utils/cookies";
import { comparePassword, hashPassword, isPasswordStrongEnough } from "@/utils/password";
import { generateXmrId } from "@/utils/otp";
import { sendOtpEmail } from "@/utils/mailer";
import {
  consumeOtp as consumeOtpRecord,
  issueOtp as issueOtpRecord,
  issueOtpBestEffort,
  OtpCooldownError,
} from "@/utils/otpStore";
import type { OtpPurpose } from "@/utils/otpStore";
import {
  deletePendingSignup,
  readPendingSignup,
  savePendingSignup,
  type PendingSignup,
} from "@/utils/pendingSignupStore";

// -----------------------------------------------------------------------
// Google OAuth + shared session/login helpers
// -----------------------------------------------------------------------

const STATE_COOKIE = "google_oauth_state";
const STATE_COOKIE_PATH = "/api/auth/google";
const OAUTH_STATE_MAX_AGE = 10 * 60 * 1000;

interface GoogleAuthBody {
  idToken?: unknown;
}

function googleOAuthConfig() {
  const clientId = process.env.GOOGLE_WEB_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_WEB_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  const frontendUrl = process.env.FRONTEND_URL;

  if (!clientId || !clientSecret || !redirectUri || !frontendUrl) {
    throw new NexusError(
      "Google OAuth requires GOOGLE_WEB_CLIENT_ID, GOOGLE_WEB_CLIENT_SECRET, GOOGLE_REDIRECT_URI, and FRONTEND_URL",
      500,
    );
  }

  return {
    clientId,
    clientSecret,
    redirectUri,
    frontendUrl: new URL(frontendUrl).origin,
  };
}

function googleOAuthClient() {
  const config = googleOAuthConfig();
  return {
    config,
    client: new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri),
  };
}

function stateMatches(expected: string | undefined, received: unknown) {
  if (typeof received !== "string" || !expected) return false;
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  return (
    expectedBuffer.length === receivedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function findOrCreateGoogleUser(info: GoogleUserInfo): Promise<UserDocument> {
  let user = await User.findOne({ googleId: info.googleId });
  if (!user) {
    // A Google sign-in for an email that already has an XMR ID account
    // links to that same account instead of creating a second, separate
    // one -- the email is the same person either way, and Google has
    // already verified it.
    user = await User.findOne({ email: info.email.toLowerCase() });
  }

  if (!user) {
    user = await User.create({
      googleId: info.googleId,
      email: info.email,
      emailVerified: true,
      name: info.name,
      profilePic: info.profilePic,
      isAdmin: adminEmails().includes(info.email.toLowerCase()),
    });
  } else {
    user.googleId = user.googleId || info.googleId;
    user.name = user.name || info.name;
    user.profilePic = user.profilePic || info.profilePic;
    user.emailVerified = true;
    if (adminEmails().includes(user.email.toLowerCase())) user.isAdmin = true;
    await user.save();
  }

  return user;
}

/**
 * Shared result shape for any successful login step (Google, XMR ID, or the
 * second step of a 2FA-protected login). If the account has 2FA enabled,
 * this does NOT create a session yet -- it hands back a short-lived
 * "pendingToken" that only POST /api/auth/2fa/verify-login can redeem.
 */
export async function completeLogin(user: UserDocument, req: Request, res: Response) {
  if (user.twoFactorEnabled) {
    return { twoFactorRequired: true as const, pendingToken: signTwoFactorPendingToken(String(user._id)) };
  }
  const { accessToken, refreshToken } = await createSessionTokens(user, req, res);
  return { twoFactorRequired: false as const, accessToken, refreshToken, user: toPublicUser(user) };
}

/**
 * Shared by the website (as a fallback/for the Android app, which has no
 * browser to run the OAuth redirect flow) and the Android app itself: both
 * obtain a Google ID token via Google Sign-In, post it here, and get back
 * either a full session or a 2FA challenge. Creates the account on first
 * sign-in.
 *
 * Express 5 forwards a rejected promise from an async route handler to the
 * error middleware on its own, so throwing NexusError here is enough -- no
 * asyncHandler wrapper needed.
 */
export async function googleSignIn(req: Request, res: Response) {
  const { idToken } = (req.body || {}) as GoogleAuthBody;
  let info: GoogleUserInfo;
  try {
    info = await verifyGoogleIdToken(typeof idToken === "string" ? idToken : undefined);
  } catch (err) {
    throw new NexusError(err instanceof Error ? err.message : "Google sign-in failed", 401);
  }
  const user = await findOrCreateGoogleUser(info);
  const result = await completeLogin(user, req, res);
  res.json(successResponse(result));
}

export function startGoogleOAuth(_req: Request, res: Response) {
  try {
    const { client } = googleOAuthClient();
    const state = randomBytes(32).toString("base64url");
    res.cookie(STATE_COOKIE, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: OAUTH_STATE_MAX_AGE,
      path: STATE_COOKIE_PATH,
    });
    res.redirect(
      client.generateAuthUrl({
        access_type: "online",
        prompt: "select_account",
        scope: ["openid", "email", "profile"],
        state,
      }),
    );
  } catch (err) {
    console.error("Could not start Google OAuth:", err);
    res.status(500).send("Google sign-in is not configured correctly.");
  }
}

export async function finishGoogleOAuth(req: Request, res: Response) {
  const stateCookie = getCookie(req, STATE_COOKIE);
  res.clearCookie(STATE_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: STATE_COOKIE_PATH,
  });

  try {
    const { config, client } = googleOAuthClient();
    if (!stateMatches(stateCookie, req.query.state)) {
      throw new Error("Google OAuth state validation failed");
    }
    if (typeof req.query.error === "string") {
      throw new Error(`Google OAuth was cancelled or rejected: ${req.query.error}`);
    }
    if (typeof req.query.code !== "string") {
      throw new Error("Google OAuth did not return an authorization code");
    }

    const { tokens } = await client.getToken(req.query.code);
    const info = await verifyGoogleIdToken(tokens.id_token ?? undefined);
    const user = await findOrCreateGoogleUser(info);
    const result = await completeLogin(user, req, res);

    if (result.twoFactorRequired) {
      res.redirect(
        303,
        `${config.frontendUrl}/auth/2fa#pendingToken=${encodeURIComponent(result.pendingToken)}`,
      );
      return;
    }
    res.redirect(303, `${config.frontendUrl}/auth/callback#token=${encodeURIComponent(result.accessToken)}`);
  } catch (err) {
    console.error("Google OAuth callback failed:", err);
    try {
      const { frontendUrl } = googleOAuthConfig();
      res.redirect(303, `${frontendUrl}/login?googleAuthError=1`);
    } catch (configError) {
      console.error("Could not redirect after Google OAuth failure:", configError);
      res.status(500).send("Google sign-in failed. Please return to the website and try again.");
    }
  }
}

/** POST /api/auth/refresh -- trades a refresh token for a new access token. */
export async function refresh(req: Request, res: Response) {
  const rawToken = readRefreshToken(req);
  if (!rawToken) {
    throw new NexusError("No refresh token provided", 401);
  }
  try {
    const { accessToken, refreshToken, user } = await rotateSessionTokens(rawToken, req, res);
    res.json(successResponse({ accessToken, refreshToken, user: toPublicUser(user) }));
  } catch (err) {
    // A concurrent refresh may already have rotated this token and set the
    // replacement cookie. Do not let a late 401 response erase that cookie.
    throw new NexusError(err instanceof Error ? err.message : "Could not refresh session", 401);
  }
}

/** POST /api/auth/logout -- ends just this one device's session. */
export async function logout(req: Request, res: Response) {
  const rawToken = readRefreshToken(req);
  if (rawToken) await revokeSessionByToken(rawToken);
  clearRefreshCookie(res);
  res.json(successResponse({ ok: true }));
}

/** POST /api/auth/logout-all -- ends every session on every device. */
export async function logoutAll(req: Request, res: Response) {
  await revokeAllSessionsForUser(String(req.user._id));
  clearRefreshCookie(res);
  res.json(successResponse({ ok: true }));
}

/** GET /api/auth/sessions -- "logged in devices" list. */
export async function listSessions(req: Request, res: Response) {
  const sessions = await listActiveSessions(String(req.user._id));
  const currentToken = readRefreshToken(req);
  const currentHash = currentToken ? hashRefreshToken(currentToken) : null;

  res.json(
    successResponse(
      sessions.map((s) => ({
        id: s._id,
        userAgent: s.userAgent,
        ip: s.ip,
        createdAt: s.createdAt,
        lastUsedAt: s.lastUsedAt,
        current: currentHash !== null && s.refreshTokenHash === currentHash,
      })),
    ),
  );
}

/** DELETE /api/auth/sessions/:id -- "log out this device" for one entry. */
export async function deleteSession(req: Request, res: Response) {
  const ok = await revokeSessionById(String(req.user._id), String(req.params.id));
  if (!ok) throw new NexusError("Session not found", 404);
  res.json(successResponse({ ok: true }));
}

// -----------------------------------------------------------------------
// XMR ID (email + password) accounts -- signup, verify, login, password reset
// -----------------------------------------------------------------------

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
 * sendOtpEmail() throws a plain Error (not a NexusError) when the mail
 * provider reports a failure -- nexus-backend's error middleware only
 * forwards a NexusError's own message to the response, so a raw Error from
 * here used to come out the other end as a bare, unhelpful "Internal
 * Server Error" instead of the real reason. Wrapping it here is what makes
 * that real reason (e.g. a Resend delivery failure) actually visible.
 */
async function sendOtpEmailOrFail(to: string, code: string, purpose: OtpPurpose) {
  try {
    await sendOtpEmail(to, code, purpose);
  } catch (err) {
    throw new NexusError(
      err instanceof Error ? err.message : "Could not send the verification email. Please try again.",
      502,
    );
  }
}

/**
 * Same send, but for call sites that must respond identically whether or
 * not anything actually happened (resend-otp, forgot-password) -- a mail
 * provider hiccup there should be logged, not turned into a 500 that
 * breaks the enumeration-safe "we responded the same either way" contract.
 */
async function sendOtpEmailBestEffort(to: string, code: string, purpose: OtpPurpose) {
  try {
    await sendOtpEmail(to, code, purpose);
  } catch (err) {
    console.error(`Failed to send ${purpose} OTP email:`, err);
  }
}

/**
 * Issues a fresh OTP (stored in Redis, see @/utils/otpStore.ts) and emails
 * it. Stays completely silent -- no email sent, no error thrown -- if a
 * code for this (user, purpose) was already sent within the resend
 * cooldown window, or if sending it fails outright, so every caller below
 * can keep responding with the same generic message regardless of whether
 * a new code actually went out.
 */
async function issueOtp(user: UserDocument, purpose: OtpPurpose) {
  const code = await issueOtpBestEffort(String(user._id), purpose);
  if (!code) return;

  const to = purpose === "reset_password" ? user.recoveryEmail || user.email : user.email;
  await sendOtpEmailBestEffort(to, code, purpose);
}

/**
 * Consumes the pending OTP for (key, purpose). Throws a NexusError(400) on
 * any failure (none pending, expired, wrong code, too many attempts). `key`
 * is either an existing user (its id is used) or, for signup -- where no
 * account exists yet to key off of -- the plain email address the OTP was
 * issued against.
 */
async function consumeOtp(key: UserDocument | string, purpose: OtpPurpose, code: string) {
  const idKey = typeof key === "string" ? key : String(key._id);
  try {
    await consumeOtpRecord(idKey, purpose, code);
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

export async function signup(req: Request, res: Response) {
  const body = (req.body || {}) as SignupBody;
  const name = str(body.name, 120);
  const email = str(body.email, 200).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!name || !email || !password) {
    throw new NexusError("name, email and password are required", 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new NexusError("That doesn't look like a valid email address", 400);
  }
  if (!isPasswordStrongEnough(password)) {
    throw new NexusError("Password must be at least 8 characters", 400);
  }

  const existingVerified = await User.findOne({ email, emailVerified: true });
  if (existingVerified) {
    throw new NexusError("An account with this email already exists", 409);
  }

  // No account is created here -- just the submitted details, held in
  // Redis against this email until the OTP below is verified. If the code
  // never arrives or nobody comes back to enter it, this key simply
  // expires and the email was never touched in MongoDB at all.
  //
  // (Also clears any unverified User document already sitting on this
  // email from before this change -- the old signup() created the account
  // immediately and only verified it after, so a run of failed OTP emails
  // left permanently-stuck, permanently-blocking accounts behind. This
  // line retires any of those the moment the same email tries again.)
  await User.deleteOne({ email, emailVerified: false });

  const pending: PendingSignup = {
    name,
    email,
    passwordHash: await hashPassword(password),
    phone: str(body.phone, 40),
    recoveryPhone: str(body.recoveryPhone, 40),
    recoveryEmail: str(body.recoveryEmail, 200).toLowerCase(),
    address: str(body.homeAddress, 500),
    billingAddress: str(body.billingAddress, 500),
    country: str(body.country, 120),
  };
  await savePendingSignup(email, pending);

  let code: string;
  try {
    code = await issueOtpRecord(email, "signup");
  } catch (err) {
    if (err instanceof OtpCooldownError) throw new NexusError(err.message, 429);
    throw err;
  }
  await sendOtpEmailOrFail(email, code, "signup");

  res
    .status(201)
    .json(
      successResponse(
        { email },
        "A verification code has been emailed to you. Enter it to finish creating your XMR ID.",
      ),
    );
}

interface IdentifierCodeBody {
  identifier?: unknown;
  code?: unknown;
}

export async function verifySignup(req: Request, res: Response) {
  const body = (req.body || {}) as IdentifierCodeBody;
  // "identifier" here is always the email the pending signup was started
  // with -- there's no XMR ID yet, since no account exists until this
  // verification succeeds.
  const email = str(body.identifier, 200).toLowerCase();
  const code = str(body.code, 12);
  if (!email || !code) {
    throw new NexusError("identifier and code are required", 400);
  }

  await consumeOtp(email, "signup", code);

  const pending = await readPendingSignup(email);
  if (!pending) {
    throw new NexusError(
      "Your signup session has expired or wasn't found. Please sign up again.",
      400,
    );
  }

  // Guards a narrow race: two verify attempts for the same pending signup,
  // or a Google sign-in on this email in between signup and verify.
  const alreadyVerified = await User.findOne({ email, emailVerified: true });
  if (alreadyVerified) {
    await deletePendingSignup(email);
    throw new NexusError("An account with this email already exists", 409);
  }

  const xmrId = await createUniqueXmrId();
  let user: UserDocument;
  try {
    user = await User.create({
      xmrId,
      email: pending.email,
      emailVerified: true,
      passwordHash: pending.passwordHash,
      name: pending.name,
      phone: pending.phone,
      recoveryPhone: pending.recoveryPhone,
      recoveryEmail: pending.recoveryEmail,
      address: pending.address,
      billingAddress: pending.billingAddress,
      country: pending.country,
      isAdmin: adminEmails().includes(email),
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      await deletePendingSignup(email);
      throw new NexusError("An account with this email already exists.", 409);
    }
    throw err;
  }
  await deletePendingSignup(email);

  const result = await completeLogin(user, req, res);
  res.json(successResponse(result));
}

interface IdentifierBody {
  identifier?: unknown;
}

export async function resendSignupOtp(req: Request, res: Response) {
  const body = (req.body || {}) as IdentifierBody;
  const email = str(body.identifier, 200).toLowerCase();

  // Always respond the same way whether or not a signup is actually
  // pending for this email, so this endpoint can't be used to check which
  // emails are registered or mid-signup.
  if (email) {
    const verifiedExists = await User.findOne({ email, emailVerified: true });
    const pending = verifiedExists ? null : await readPendingSignup(email);
    if (pending) {
      const code = await issueOtpBestEffort(email, "signup");
      if (code) await sendOtpEmailBestEffort(email, code, "signup");
    }
  }
  res.json(
    successResponse(null, "If a signup is pending for that email, a new code has been emailed."),
  );
}

interface LoginBody {
  xmrId?: unknown;
  password?: unknown;
}

export async function login(req: Request, res: Response) {
  const body = (req.body || {}) as LoginBody;
  const identifier = str(body.xmrId, 200);
  const password = typeof body.password === "string" ? body.password : "";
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
    // Accounts are only ever created already-verified now (see signup()/
    // verifySignup()) -- reaching this means a leftover row from before
    // that change. There's no pending signup record to reissue a code
    // against, so the only way forward is a fresh signup, which will also
    // retire this stuck row the moment it's resubmitted.
    throw new NexusError(
      "This account was never verified. Please sign up again with this email to get a new verification code.",
      403,
    );
  }

  const result = await completeLogin(user, req, res);
  res.json(successResponse(result));
}

export async function forgotPassword(req: Request, res: Response) {
  const body = (req.body || {}) as IdentifierBody;
  const identifier = str(body.identifier, 200);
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
}

interface ResetPasswordBody {
  identifier?: unknown;
  code?: unknown;
  newPassword?: unknown;
}

export async function resetPassword(req: Request, res: Response) {
  const body = (req.body || {}) as ResetPasswordBody;
  const identifier = str(body.identifier, 200);
  const code = str(body.code, 12);
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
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
}
