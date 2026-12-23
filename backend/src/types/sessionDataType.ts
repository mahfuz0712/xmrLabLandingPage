import type { HydratedDocument,Types } from "mongoose";

export interface SessionRecord {
  user: Types.ObjectId;
  // sha256 hex of the active refresh token -- never store it in plaintext.
  refreshTokenHash: string;
  previousRefreshTokenHash?: string;
  previousRefreshTokenEncrypted?: string;
  previousRefreshTokenValidUntil?: Date;
  userAgent: string;
  ip: string;
  lastUsedAt: Date;
  expiresAt: Date;
  revoked: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type SessionDocument = HydratedDocument<SessionRecord>;