import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import Session from "@/models/Session.js";
import User from "@/models/User.js";
import type { UserDocument } from "@/models/User.js";
import { signAccessToken } from "@/utils/jwt.js";
import { REFRESH_COOKIE, getCookie, setRefreshCookie } from "@/utils/cookies.js";

export { clearRefreshCookie } from "@/utils/cookies.js";

const REFRESH_TOKEN_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30);
const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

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
 * is overwritten) and a new one is issued. This limits how long a stolen
 * refresh token is useful for, and makes reuse of an old, already-rotated
 * token detectable (it will simply fail to match any session).
 */
export async function rotateSessionTokens(
  rawRefreshToken: string,
  req: Request,
  res: Response,
): Promise<IssuedSession & { user: UserDocument }> {
  const session = await Session.findOne({
    refreshTokenHash: hashToken(rawRefreshToken),
    revoked: false,
  });
  if (!session || session.expiresAt.getTime() < Date.now()) {
    throw new Error("Refresh token is invalid, expired, or has been revoked");
  }

  const user = await User.findById(session.user);
  if (!user) {
    throw new Error("User no longer exists");
  }

  const newRefreshToken = newRawRefreshToken();
  session.refreshTokenHash = hashToken(newRefreshToken);
  session.lastUsedAt = new Date();
  session.expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  session.userAgent = userAgentOf(req);
  session.ip = clientIp(req);
  await session.save();

  setRefreshCookie(res, newRefreshToken, REFRESH_TOKEN_TTL_MS);
  return { accessToken: signAccessToken(user), refreshToken: newRefreshToken, user };
}

export async function revokeSessionByToken(rawRefreshToken: string): Promise<void> {
  await Session.updateOne({ refreshTokenHash: hashToken(rawRefreshToken) }, { revoked: true });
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
