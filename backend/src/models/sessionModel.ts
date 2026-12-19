import { model, Schema } from "mongoose";
import type { SessionRecord } from "@/types/sessionDataType";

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
