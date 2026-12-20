import type { Request, Response, RequestHandler } from "express";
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
import { asyncHandler } from "@/utils/asyncHandler";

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
 */
export const googleSignIn: RequestHandler<Record<string, never>, unknown, GoogleAuthBody> = asyncHandler(
  async (req, res) => {
    const { idToken } = req.body || {};
    let info: GoogleUserInfo;
    try {
      info = await verifyGoogleIdToken(idToken);
    } catch (err) {
      throw new NexusError(err instanceof Error ? err.message : "Google sign-in failed", 401);
    }
    const user = await findOrCreateGoogleUser(info);
    const result = await completeLogin(user, req, res);
    res.json(successResponse(result));
  },
);

export const startGoogleOAuth: RequestHandler = (_req, res) => {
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

export const finishGoogleOAuth: RequestHandler = async (req: Request, res: Response) => {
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
export const refresh: RequestHandler = asyncHandler(async (req, res) => {
  const rawToken = readRefreshToken(req);
  if (!rawToken) {
    throw new NexusError("No refresh token provided", 401);
  }
  try {
    const { accessToken, refreshToken, user } = await rotateSessionTokens(rawToken, req, res);
    res.json(successResponse({ accessToken, refreshToken, user: toPublicUser(user) }));
  } catch (err) {
    clearRefreshCookie(res);
    throw new NexusError(err instanceof Error ? err.message : "Could not refresh session", 401);
  }
});

/** POST /api/auth/logout -- ends just this one device's session. */
export const logout: RequestHandler = asyncHandler(async (req, res) => {
  const rawToken = readRefreshToken(req);
  if (rawToken) await revokeSessionByToken(rawToken);
  clearRefreshCookie(res);
  res.json(successResponse({ ok: true }));
});

/** POST /api/auth/logout-all -- ends every session on every device. */
export const logoutAll: RequestHandler = asyncHandler(async (req, res) => {
  await revokeAllSessionsForUser(String(req.user._id));
  clearRefreshCookie(res);
  res.json(successResponse({ ok: true }));
});

/** GET /api/auth/sessions -- "logged in devices" list. */
export const listSessions: RequestHandler = asyncHandler(async (req, res) => {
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
});

/** DELETE /api/auth/sessions/:id -- "log out this device" for one entry. */
export const deleteSession: RequestHandler = asyncHandler(async (req, res) => {
  const ok = await revokeSessionById(String(req.user._id), req.params.id);
  if (!ok) throw new NexusError("Session not found", 404);
  res.json(successResponse({ ok: true }));
});
