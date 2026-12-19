import jwt from "jsonwebtoken";
import type { JwtPayload, SignOptions } from "jsonwebtoken";
import type { UserDocument } from "@/types/userDataType";

// Short-lived on purpose: this is the token sent on every API request (in
// the Authorization header). If it leaks (e.g. an XSS bug, a log, a proxy)
// it stops working on its own within minutes. Long-lived sessions live in
// the refresh token instead (see utils/sessionTokens.ts), which never
// travels in a header and is stored as an httpOnly cookie (web) or in
// encrypted storage (Android) rather than in page-readable memory.
const ACCESS_TOKEN_EXPIRES_IN = (process.env.ACCESS_TOKEN_TTL || "15m") as NonNullable<
  SignOptions["expiresIn"]
>;
const TWO_FACTOR_PENDING_EXPIRES_IN = "5m";

interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  isAdmin: boolean;
  typ: "access";
}

interface TwoFactorPendingPayload extends JwtPayload {
  sub: string;
  typ: "2fa_pending";
}

export function signAccessToken(
  user: Pick<UserDocument, "_id" | "email" | "isAdmin">,
): string {
  const secret = requireSecret();
  return jwt.sign(
    { sub: String(user._id), email: user.email, isAdmin: !!user.isAdmin, typ: "access" },
    secret,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN },
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const secret = requireSecret();
  const payload = jwt.verify(token, secret);
  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.isAdmin !== "boolean" ||
    payload.typ !== "access"
  ) {
    throw new Error("Invalid access token payload");
  }
  return payload as AccessTokenPayload;
}

/**
 * Issued instead of a full session when a login (Google or XMR ID) succeeds
 * on an account that has 2FA enabled. Only usable against
 * POST /api/auth/2fa/verify-login, and only to finish that *same* login.
 */
export function signTwoFactorPendingToken(userId: string): string {
  const secret = requireSecret();
  return jwt.sign({ sub: userId, typ: "2fa_pending" }, secret, {
    expiresIn: TWO_FACTOR_PENDING_EXPIRES_IN,
  });
}

export function verifyTwoFactorPendingToken(token: string): TwoFactorPendingPayload {
  const secret = requireSecret();
  const payload = jwt.verify(token, secret);
  if (typeof payload === "string" || typeof payload.sub !== "string" || payload.typ !== "2fa_pending") {
    throw new Error("Invalid two-factor pending token");
  }
  return payload as TwoFactorPendingPayload;
}

function requireSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set (see backend/README.md)");
  }
  return secret;
}
