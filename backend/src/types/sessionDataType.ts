import type { HydratedDocument,Types } from "mongoose";

export interface SessionRecord {
  user: Types.ObjectId;
  // sha256 hex of the actual refresh token -- we never store the raw token.
  refreshTokenHash: string;
  userAgent: string;
  ip: string;
  lastUsedAt: Date;
  expiresAt: Date;
  revoked: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type SessionDocument = HydratedDocument<SessionRecord>;