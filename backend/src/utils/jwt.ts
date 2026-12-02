import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import type { UserDocument } from "@/models/User.js";

const EXPIRES_IN = "180d";

interface SessionPayload extends JwtPayload {
  sub: string;
  email: string;
  isAdmin: boolean;
}

export function signSession(
  user: Pick<UserDocument, "_id" | "email" | "isAdmin">,
): string {
  const secret = requireSecret();
  return jwt.sign(
    { sub: String(user._id), email: user.email, isAdmin: !!user.isAdmin },
    secret,
    { expiresIn: EXPIRES_IN },
  );
}

export function verifySession(token: string): SessionPayload {
  const secret = requireSecret();
  const payload = jwt.verify(token, secret);
  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.isAdmin !== "boolean"
  ) {
    throw new Error("Invalid session token payload");
  }
  return payload as SessionPayload;
}

function requireSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set (see backend/.env.example)");
  }
  return secret;
}
