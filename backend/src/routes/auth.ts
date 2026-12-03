import { randomBytes, timingSafeEqual } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { Router } from "express";
import User from "@/models/User.js";
import { verifyGoogleIdToken, type GoogleUserInfo } from "@/utils/googleAuth.js";
import { signSession } from "@/utils/jwt.js";
import type { Request, RequestHandler } from "express";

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
    client: new OAuth2Client(
      config.clientId,
      config.clientSecret,
      config.redirectUri,
    ),
  };
}

function getCookie(req: Request, name: string) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie?.slice(name.length + 1);
}

function stateMatches(expected: string | undefined, received: unknown) {
  if (typeof received !== "string" || !expected) return false;
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

async function createSession(info: GoogleUserInfo) {
  let user = await User.findOne({ googleId: info.googleId });
  if (!user) {
    user = await User.create({
      googleId: info.googleId,
      email: info.email,
      name: info.name,
      profilePic: info.profilePic,
      isAdmin: adminEmails().includes(info.email.toLowerCase()),
    });
  } else {
    user.name = info.name || user.name;
    user.profilePic = info.profilePic || user.profilePic;
    if (adminEmails().includes(user.email.toLowerCase())) user.isAdmin = true;
    await user.save();
  }

  return {
    token: signSession(user),
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      profilePic: user.profilePic,
      address: user.address,
      country: user.country,
      isAdmin: user.isAdmin,
    },
  };
}

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Shared by the website and the Android app: both obtain a Google ID token
 * via Google Sign-In, post it here, and get back our own long-lived session
 * JWT plus the user's profile. Creates the account on first sign-in.
 */
const googleSignIn: RequestHandler<
  Record<string, never>,
  unknown,
  GoogleAuthBody
> = async (req, res) => {
  try {
    const { idToken } = req.body || {};
    const info = await verifyGoogleIdToken(idToken);
    res.json(await createSession(info));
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
      throw new Error(
        `Google OAuth was cancelled or rejected: ${req.query.error}`,
      );
    }
    if (typeof req.query.code !== "string") {
      throw new Error("Google OAuth did not return an authorization code");
    }

    const { tokens } = await client.getToken(req.query.code);
    const info = await verifyGoogleIdToken(tokens.id_token ?? undefined);
    const session = await createSession(info);
    res.redirect(
      303,
      `${config.frontendUrl}/auth/callback#token=${encodeURIComponent(session.token)}`,
    );
  } catch (err) {
    console.error("Google OAuth callback failed:", err);
    try {
      const { frontendUrl } = googleOAuthConfig();
      res.redirect(303, `${frontendUrl}/login?googleAuthError=1`);
    } catch (configError) {
      console.error("Could not redirect after Google OAuth failure:", configError);
      res
        .status(500)
        .send("Google sign-in failed. Please return to the website and try again.");
    }
  }
};

router.get("/google/start", startGoogleOAuth);
router.get("/google/callback", finishGoogleOAuth);
router.post("/google", googleSignIn);

export default router;
