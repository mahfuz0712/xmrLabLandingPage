import { model, Schema } from "mongoose";
import type {UserRecord} from "@/types/userDataType.js";

const userSchema = new Schema<UserRecord>(
  {
    googleId: { type: String, unique: true, sparse: true, index: true },
    xmrId: { type: String, unique: true, sparse: true, index: true },
    passwordHash: { type: String, select: false },

    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, default: false },

    name: { type: String, default: "" },
    profilePic: { type: String, default: "" },

    address: { type: String, default: "" },
    billingAddress: { type: String, default: "" },
    country: { type: String, default: "" },

    phone: { type: String, default: "" },
    recoveryPhone: { type: String, default: "" },
    recoveryEmail: { type: String, default: "", lowercase: true, trim: true },

    isAdmin: { type: Boolean, default: false },

    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: undefined, select: false },
    twoFactorBackupCodeHashes: { type: [String], default: [], select: false },
  },
  { timestamps: true },
);

export default model<UserRecord>("User", userSchema);
