import mongoose from "mongoose";

// deviceId is the Android app's Settings.Secure.ANDROID_ID for the tablet/
// phone it's running on -- see BUILDING-BACKEND.md for why this is used
// instead of IMEI/hardware serial (both are unreadable by a normal app on
// Android 10+, and most XMR Lab devices are WiFi-only tablets with no IMEI
// at all). model/buildNumber are purely descriptive, shown to the user and
// the admin for identification -- they are NOT part of the activation
// match, because a device's build number legitimately changes after a
// system/OTA update.
const deviceSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deviceId: { type: String, required: true, unique: true, trim: true },
    model: { type: String, required: true, trim: true },
    buildNumber: { type: String, required: true, trim: true },
    bkashTransactionId: { type: String, required: true, trim: true },
    bkashAmount: { type: Number, required: true, default: 400 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model("Device", deviceSchema);
