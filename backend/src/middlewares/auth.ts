import User from "@/models/User.js";
import type { RequestHandler } from "express";
import { verifySession } from "@/utils/jwt.js";

/**
 * Requires a valid "Authorization: Bearer <session jwt>" header (issued by
 * POST /api/auth/google). Attaches the authenticated Mongo user document to
 * req.user. Responds 401 if missing/invalid/expired, 404 if the user was
 * deleted after the token was issued.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "Missing bearer token" });
    }

    const payload = verifySession(token);
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(404).json({ error: "User no longer exists" });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};
