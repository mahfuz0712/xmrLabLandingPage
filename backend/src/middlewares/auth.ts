import User from "@/models/User.js";
import type { RequestHandler } from "express";
import { verifyAccessToken } from "@/utils/jwt.js";

/**
 * Requires a valid "Authorization: Bearer <access token>" header. Access
 * tokens are short-lived (see utils/jwt.ts) -- a request with an expired one
 * gets 401 here, and the client is expected to call POST /api/auth/refresh
 * (using its refresh-token cookie or, for the Android app, its stored
 * refresh token) to get a new one, then retry.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "Missing bearer token" });
    }

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(404).json({ error: "User no longer exists" });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired access token" });
  }
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};
