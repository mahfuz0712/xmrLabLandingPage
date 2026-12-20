import type { RequestHandler } from "express";
import { NexusError, successResponse } from "nexus-backend";
import Device from "@/models/deviceModel";
import { asyncHandler } from "@/utils/asyncHandler";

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
export const checkActivation: RequestHandler<
  Record<string, never>,
  unknown,
  ActivationCheckBody
> = asyncHandler(async (req, res) => {
  const { deviceId } = req.body || {};
  if (!deviceId) {
    throw new NexusError("deviceId is required", 400);
  }

  const device = await Device.findOne({ owner: req.user._id, deviceId: String(deviceId).trim() });

  if (!device) {
    return res.json(successResponse({ authorized: false, reason: "not_registered" }));
  }
  if (device.status !== "approved") {
    // "pending" | "rejected"
    return res.json(successResponse({ authorized: false, reason: device.status }));
  }

  res.json(successResponse({ authorized: true, reason: "approved" }));
});
