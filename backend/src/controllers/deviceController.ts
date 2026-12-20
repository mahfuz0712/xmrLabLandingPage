import type { RequestHandler } from "express";
import { NexusError, successResponse } from "nexus-backend";
import Device from "@/models/deviceModel";
import { asyncHandler } from "@/utils/asyncHandler";

const ACTIVATION_FEE_BDT = 400;

interface RegisterDeviceBody {
  deviceId?: unknown;
  model?: unknown;
  buildNumber?: unknown;
  bkashTransactionId?: unknown;
}

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code: unknown }).code === 11000;
}

export const listDevices: RequestHandler = asyncHandler(async (req, res) => {
  const devices = await Device.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(successResponse(devices));
});

export const registerDevice: RequestHandler<
  Record<string, never>,
  unknown,
  RegisterDeviceBody
> = asyncHandler(async (req, res) => {
  const { deviceId, model, buildNumber, bkashTransactionId } = req.body || {};

  if (!deviceId || !model || !buildNumber || !bkashTransactionId) {
    throw new NexusError("deviceId, model, buildNumber and bkashTransactionId are all required", 400);
  }

  let device;
  try {
    device = await Device.create({
      owner: req.user._id,
      deviceId: String(deviceId).trim(),
      model: String(model).trim(),
      buildNumber: String(buildNumber).trim(),
      bkashTransactionId: String(bkashTransactionId).trim(),
      bkashAmount: ACTIVATION_FEE_BDT,
      status: "pending",
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      throw new NexusError(
        "This device is already registered (to you or another account). Contact support if this is a mistake.",
        409,
      );
    }
    throw err;
  }

  res.status(201).json(successResponse(device));
});
