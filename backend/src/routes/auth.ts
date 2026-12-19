import { timingSafeEqual } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { Router } from "express";
import User from "@/models/User.js";
import type { UserDocument } from "@/models/User.js";
import { verifyGoogleIdToken, type GoogleUserInfo } from "@/utils/googleAuth.js";
import { signTwoFactorPendingToken } from "@/utils/jwt.js";
import { toPublicUser } from "@/utils/userView.js";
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
} from "@/utils/sessionTokens.js";
import { getCookie } from "@/utils/cookies.js";
import { requireAuth } from "@/middlewares/authMiddleware.js";
import type { Request, Response, RequestHandler } from "express";
import { randomBytes } from "node:crypto";

const router = Router();
const STATE_COOKIE = "google_oauth_state";
const STATE_COOKIE_PATH = "/api/auth/google";
const OAUTH_STATE_MAX_AGE = 10 * 60 * 1000;

interface GoogleAuthBody {
  idToken?: string;
}

function googleOAuthConfig() {
  const clientId = process.env.GOOGLE_WEB_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_WEB_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  const frontendUrl = process.env.FRONTEND_URL;

  if (!clientId || !clientSecret || !redirectUri || !frontendUrl) {
    throw new Error(
      "Google OAuth requires GOOGLE_WEB_CLIENT_ID, GOOGLE_WEB_CLIENT_SECRET, GOOGLE_REDIRECT_URI, and FRONTEND_URL",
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

async function findOrCreateGoogleUser(info: GoogleUserInfo): Promise<UserDocument> {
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
async function completeLogin(user: UserDocument, req: Request, res: Response) {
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
 */
const googleSignIn: RequestHandler<Record<string, never>, unknown, GoogleAuthBody> = async (
  req,
  res,
) => {
  try {
    const { idToken } = req.body || {};
    const info = await verifyGoogleIdToken(idToken);
    const user = await findOrCreateGoogleUser(info);
    res.json(await completeLogin(user, req, res));
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : "Google sign-in failed",
    });
  }
};

const startGoogleOAuth: RequestHandler = (_req, res) => {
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
};

const finishGoogleOAuth: RequestHandler = async (req, res) => {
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
};

/** POST /api/auth/refresh -- trades a refresh token for a new access token. */
const refresh: RequestHandler = async (req, res) => {
  const rawToken = readRefreshToken(req);
  if (!rawToken) {
    return res.status(401).json({ error: "No refresh token provided" });
  }
  try {
    const { accessToken, refreshToken, user } = await rotateSessionTokens(rawToken, req, res);
    res.json({ accessToken, refreshToken, user: toPublicUser(user) });
  } catch (err) {
    clearRefreshCookie(res);
    res.status(401).json({ error: err instanceof Error ? err.message : "Could not refresh session" });
  }
};

/** POST /api/auth/logout -- ends just this one device's session. */
const logout: RequestHandler = async (req, res) => {
  const rawToken = readRefreshToken(req);
  if (rawToken) await revokeSessionByToken(rawToken);
  clearRefreshCookie(res);
  res.json({ ok: true });
};

/** POST /api/auth/logout-all -- ends every session on every device. */
const logoutAll: RequestHandler = async (req, res) => {
  await revokeAllSessionsForUser(String(req.user._id));
  clearRefreshCookie(res);
  res.json({ ok: true });
};

/** GET /api/auth/sessions -- "logged in devices" list. */
const listSessions: RequestHandler = async (req, res) => {
  const sessions = await listActiveSessions(String(req.user._id));
  const currentToken = readRefreshToken(req);
  const currentHash = currentToken ? hashRefreshToken(currentToken) : null;

  res.json(
    sessions.map((s) => ({
      id: s._id,
      userAgent: s.userAgent,
      ip: s.ip,
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt,
      current: currentHash !== null && s.refreshTokenHash === currentHash,
    })),
  );
};

/** DELETE /api/auth/sessions/:id -- "log out this device" for one entry. */
const deleteSession: RequestHandler = async (req, res) => {
  const ok = await revokeSessionById(String(req.user._id), req.params.id);
  if (!ok) return res.status(404).json({ error: "Session not found" });
  res.json({ ok: true });
};

router.get("/google/start", startGoogleOAuth);
router.get("/google/callback", finishGoogleOAuth);
router.post("/google", googleSignIn);

router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/logout-all", requireAuth, logoutAll);
router.get("/sessions", requireAuth, listSessions);
router.delete("/sessions/:id", requireAuth, deleteSession);

export { completeLogin };
export default router;
