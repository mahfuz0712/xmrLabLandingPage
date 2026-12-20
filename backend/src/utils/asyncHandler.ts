import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Wraps an async route handler so a rejected promise (including a thrown
 * NexusError) reaches `next(err)` instead of becoming an unhandled
 * rejection. This project is on Express 4, which -- unlike Express 5 --
 * does NOT do this automatically, so every async handler that throws
 * instead of calling `res...` directly must be wrapped in this (or wrap
 * itself in its own try/catch) for nexus-backend's `errorMiddleware` to
 * ever see the error.
 */
export function asyncHandler<P = any, ResBody = any, ReqBody = any, ReqQuery = any>(
  fn: (
    req: Request<P, ResBody, ReqBody, ReqQuery>,
    res: Response<ResBody>,
    next: NextFunction,
  ) => Promise<unknown>,
): RequestHandler<P, ResBody, ReqBody, ReqQuery> {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
