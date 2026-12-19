import { Router } from "express";
import Device from "@/models/Device.js";
import { requireAuth } from "@/middlewares/authMiddleware.js";
import type { RequestHandler } from "express";

const router = Router();
interface ActivationCheckBody {
  deviceId?: unknown;
}

/**
 * Called by the Android app itself (not the website) right after Google
 * Sign-In, before it's allowed to proceed past the activation gate.
 *
 * Only deviceId (ANDROID_ID) decides the match -- model/buildNumber are
 * accepted and stored for the admin's visibility only, never compared,
 * because a device's build number legitimately changes after an OTA/
 * system update and would otherwise lock out an already-approved device.
 */
const checkActivation: RequestHandler<
  Record<string, never>,
  unknown,
  ActivationCheckBody
> = async (req, res) => {
  const { deviceId } = req.body || {};
  if (!deviceId) {
    return res.status(400).json({ error: "deviceId is required" });
  }

  const device = await Device.findOne({ owner: req.user._id, deviceId: String(deviceId).trim() });

  if (!device) {
    return res.json({ authorized: false, reason: "not_registered" });
  }
  if (device.status !== "approved") {
    return res.json({ authorized: false, reason: device.status }); // "pending" | "rejected"
  }

  res.json({ authorized: true, reason: "approved" });
};
router.post("/check", requireAuth, checkActivation);

export default router;
