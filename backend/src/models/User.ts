import { model, Schema } from "mongoose";
import type { HydratedDocument } from "mongoose";

export interface UserRecord {
  googleId: string;
  email: string;
  name: string;
  profilePic: string;
  address: string;
  country: string;
  isAdmin: boolean;
}

export type UserDocument = HydratedDocument<UserRecord>;

const userSchema = new Schema<UserRecord>(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    name: { type: String, default: "" },
    profilePic: { type: String, default: "" },
    address: { type: String, default: "" },
    country: { type: String, default: "" },
    isAdmin: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default model<UserRecord>("User", userSchema);
