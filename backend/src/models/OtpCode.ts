import { model, Schema, Types } from "mongoose";
import type { HydratedDocument } from "mongoose";

export type OtpPurpose = "signup" | "reset_password";

export interface OtpCodeRecord {
  user: Types.ObjectId;
  purpose: OtpPurpose;
  // sha256 hex of the 6-digit code -- the raw code is only ever emailed,
  // never stored.
  codeHash: string;
  attempts: number;
  consumed: boolean;
  expiresAt: Date;
}

export type OtpCodeDocument = HydratedDocument<OtpCodeRecord>;

const otpCodeSchema = new Schema<OtpCodeRecord>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    purpose: { type: String, enum: ["signup", "reset_password"], required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    consumed: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

otpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default model<OtpCodeRecord>("OtpCode", otpCodeSchema);
