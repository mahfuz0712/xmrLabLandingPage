import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import type { Request, Response } from "express";
import Session from "@/models/sessionModel";
import User from "@/models/userModel";
import type { UserDocument } from "@/types/userDataType";
import { signAccessToken } from "@/utils/jwt";
import { REFRESH_COOKIE, getCookie, setRefreshCookie } from "@/utils/cookies";

export { clearRefreshCookie } from "@/utils/cookies";

const REFRESH_TOKEN_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30);
const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_REUSE_GRACE_MS = 30_000;

export interface IssuedSession {
  accessToken: string;
  // Raw refresh token -- only ever exposed at the moment it's issued/rotated.
  // The frontend should ignore this field (it already has the cookie); the
  // Android app (no cookie jar) stores it itself and sends it back as a
  // `refreshToken` body field on /api/auth/refresh.
  refreshToken: string;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function newRawRefreshToken(): string {
  return randomBytes(48).toString("hex");
}

function refreshTokenEncryptionKey(): Buffer {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set (see backend/README.md)");
  }
  return createHash("sha256")
    .update("xmr-lab-refresh-grace:")
    .update(secret)
    .digest();
}

function encryptRefreshToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", refreshTokenEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), ciphertext]
    .map((part) => part.toString("base64"))
    .join(".");
}

function decryptRefreshToken(encryptedToken: string): string {
  const [encodedIv, encodedTag, encodedCiphertext] = encryptedToken.split(".");
  if (!encodedIv || !encodedTag || !encodedCiphertext) {
    throw new Error("Stored refresh token grace data is malformed");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    refreshTokenEncryptionKey(),
    Buffer.from(encodedIv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(encodedTag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

async function recoverConcurrentRefresh(
  tokenHash: string,
  res: Response,
): Promise<(IssuedSession & { user: UserDocument }) | null> {
  const now = new Date();
  const session = await Session.findOne({
    previousRefreshTokenHash: tokenHash,
    previousRefreshTokenValidUntil: { $gt: now },
    revoked: false,
    expiresAt: { $gt: now },
  }).select("+previousRefreshTokenEncrypted");

  if (!session?.previousRefreshTokenEncrypted) return null;

  const refreshToken = decryptRefreshToken(
    session.previousRefreshTokenEncrypted,
  );
  const user = await User.findById(session.user);
  if (!user) {
    throw new Error("User no longer exists");
  }

  // A page that's reloaded again before its /auth/refresh response (and
  // the Set-Cookie it carries) was actually applied re-sends this same
  // now-previous token -- that's normal, not reuse, and lands here every
  // time. Without sliding the window forward on each of those, someone who
  // keeps reloading faster than a round trip for longer than the original
  // grace period eventually outlasts it and gets logged out even though
  // every single request they sent was legitimate. Each successful
  // recovery is itself a sign of exactly that still happening, so it
  // extends the window rather than leaving it fixed to the original
  // rotation's timestamp.
  await Session.updateOne(
    { _id: session._id, previousRefreshTokenHash: tokenHash },
    { $set: { previousRefreshTokenValidUntil: new Date(now.getTime() + REFRESH_TOKEN_REUSE_GRACE_MS) } },
  );

  setRefreshCookie(res, refreshToken, REFRESH_TOKEN_TTL_MS);
  return { accessToken: signAccessToken(user), refreshToken, user };
}

function clientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "";
}

function userAgentOf(req: Request): string {
  return String(req.headers["user-agent"] || "").slice(0, 300);
}

/** Creates a brand-new session (at login) and sets the refresh cookie. */
export async function createSessionTokens(
  user: Pick<UserDocument, "_id" | "email" | "isAdmin">,
  req: Request,
  res: Response,
): Promise<IssuedSession> {
  const refreshToken = newRawRefreshToken();
  await Session.create({
    user: user._id,
    refreshTokenHash: hashToken(refreshToken),
    userAgent: userAgentOf(req),
    ip: clientIp(req),
    lastUsedAt: new Date(),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });

  setRefreshCookie(res, refreshToken, REFRESH_TOKEN_TTL_MS);
  return { accessToken: signAccessToken(user), refreshToken };
}

/** Reads a refresh token from the cookie (web) or the JSON body (Android). */
export function readRefreshToken(req: Request): string | undefined {
  const fromCookie = getCookie(req, REFRESH_COOKIE);
  if (fromCookie) return fromCookie;
  const body = req.body as { refreshToken?: unknown } | undefined;
  return typeof body?.refreshToken === "string" ? body.refreshToken : undefined;
}

/**
 * Rotates a refresh token: the old one stops working immediately (its hash
 * is overwritten) and a new one is issued. For a brief grace period, a
 * repeated request using the just-rotated token receives the same replacement
 * token, so concurrent refreshes converge instead of invalidating the session.
 * Reuse after that grace period fails.
 */
export async function rotateSessionTokens(
  rawRefreshToken: string,
  req: Request,
  res: Response,
): Promise<IssuedSession & { user: UserDocument }> {
  const currentTokenHash = hashToken(rawRefreshToken);
  const now = new Date();
  const session = await Session.findOne({
    refreshTokenHash: currentTokenHash,
    revoked: false,
    expiresAt: { $gt: now },
  });

  if (!session) {
    const recovered = await recoverConcurrentRefresh(currentTokenHash, res);
    if (recovered) return recovered;

    throw new Error("Refresh token is invalid, expired, or has been revoked");
  }

  const user = await User.findById(session.user);
  if (!user) {
    throw new Error("User no longer exists");
  }

  const newRefreshToken = newRawRefreshToken();
  const rotatedAt = new Date();
  const rotation = await Session.updateOne(
    {
      _id: session._id,
      refreshTokenHash: currentTokenHash,
      revoked: false,
      expiresAt: { $gt: rotatedAt },
    },
    {
      $set: {
        refreshTokenHash: hashToken(newRefreshToken),
        previousRefreshTokenHash: currentTokenHash,
        previousRefreshTokenEncrypted: encryptRefreshToken(newRefreshToken),
        previousRefreshTokenValidUntil: new Date(
          rotatedAt.getTime() + REFRESH_TOKEN_REUSE_GRACE_MS,
        ),
        lastUsedAt: rotatedAt,
        expiresAt: new Date(rotatedAt.getTime() + REFRESH_TOKEN_TTL_MS),
        userAgent: userAgentOf(req),
        ip: clientIp(req),
      },
    },
  );

  if (rotation.modifiedCount === 0) {
    const recovered = await recoverConcurrentRefresh(currentTokenHash, res);
    if (recovered) return recovered;

    throw new Error("Refresh token was rotated by another request");
  }

  setRefreshCookie(res, newRefreshToken, REFRESH_TOKEN_TTL_MS);
  return { accessToken: signAccessToken(user), refreshToken: newRefreshToken, user };
}

export async function revokeSessionByToken(rawRefreshToken: string): Promise<void> {
  const tokenHash = hashToken(rawRefreshToken);
  const now = new Date();
  await Session.updateOne(
    {
      $or: [
        { refreshTokenHash: tokenHash },
        {
          previousRefreshTokenHash: tokenHash,
          previousRefreshTokenValidUntil: { $gt: now },
        },
      ],
    },
    { revoked: true },
  );
}

export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  await Session.updateMany({ user: userId, revoked: false }, { revoked: true });
}

export async function revokeSessionById(userId: string, sessionId: string): Promise<boolean> {
  const result = await Session.updateOne(
    { _id: sessionId, user: userId, revoked: false },
    { revoked: true },
  );
  return result.modifiedCount > 0;
}

export async function listActiveSessions(userId: string) {
  return Session.find({ user: userId, revoked: false, expiresAt: { $gt: new Date() } }).sort({
    lastUsedAt: -1,
  });
}

export function hashRefreshToken(rawRefreshToken: string): string {
  return hashToken(rawRefreshToken);
}
