import type { Request, Response } from "express";

export function getCookie(req: Request, name: string): string | undefined {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : undefined;
}

/**
 * The refresh-token cookie. It's scoped to /api/auth (not the whole site)
 * since only the auth endpoints need it, and marked SameSite=None + Secure
 * because the frontend and backend are separate Render services (different
 * hostnames) -- a request from the website to the API is cross-site from
 * the browser's point of view, so SameSite=Lax/Strict would silently drop
 * the cookie. This requires HTTPS everywhere, which Render already gives us.
 */
export const REFRESH_COOKIE = "xmrlab_refresh_token";
export const REFRESH_COOKIE_PATH = "/api/auth";

export function setRefreshCookie(res: Response, token: string, maxAgeMs: number) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: REFRESH_COOKIE_PATH,
    maxAge: maxAgeMs,
  });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: REFRESH_COOKIE_PATH,
  });
}
