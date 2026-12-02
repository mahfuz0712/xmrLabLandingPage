import jwt from "jsonwebtoken";

const EXPIRES_IN = "180d"; // long-lived: re-logging in on a phone repeatedly is bad UX

export function signSession(user) {
  const secret = requireSecret();
  return jwt.sign(
    { sub: String(user._id), email: user.email, isAdmin: !!user.isAdmin },
    secret,
    { expiresIn: EXPIRES_IN },
  );
}

export function verifySession(token) {
  const secret = requireSecret();
  return jwt.verify(token, secret);
}

function requireSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set (see backend/.env.example)");
  }
  return secret;
}
