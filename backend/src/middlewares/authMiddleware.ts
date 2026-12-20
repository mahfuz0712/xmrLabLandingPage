import type { NextFunction, Request, Response } from "express";
import User from "@/models/userModel";
import { verifyAccessToken } from "@/utils/jwt";
import { NexusError } from "nexus-backend";

/**
 * Requires a valid "Authorization: Bearer <access token>" header. Access
 * tokens are short-lived (see utils/jwt.ts) -- a request with an expired one
 * gets 401 here, and the client is expected to call POST /api/auth/refresh
 * (using its refresh-token cookie or, for the Android app, its stored
 * refresh token) to get a new one, then retry.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new NexusError("Missing bearer token", 401);
    }

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user) {
      throw new NexusError("User no longer exists", 404);
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof NexusError) return next(err);
    next(new NexusError("Invalid or expired access token", 401));
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user?.isAdmin) {
    return next(new NexusError("Admin access required", 403));
  }
  next();
}
