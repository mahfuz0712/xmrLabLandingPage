import { model, Schema, Types } from "mongoose";
import type { HydratedDocument } from "mongoose";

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

const sessionSchema = new Schema<SessionRecord>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    refreshTokenHash: { type: String, required: true, unique: true, index: true },
    userAgent: { type: String, default: "" },
    ip: { type: String, default: "" },
    lastUsedAt: { type: Date, default: () => new Date() },
    expiresAt: { type: Date, required: true },
    revoked: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

// Let MongoDB clean up long-expired sessions on its own (revoked or not --
// an expired refresh token can never be used again anyway).
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default model<SessionRecord>("Session", sessionSchema);
