import type { Request, Response } from "express";
import { NexusError, successResponse } from "nexus-backend";
import Device from "@/models/deviceModel";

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

export async function listDevices(req: Request, res: Response) {
  const devices = await Device.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(successResponse(devices));
}

export async function registerDevice(req: Request, res: Response) {
  const { deviceId, model, buildNumber, bkashTransactionId } = (req.body || {}) as RegisterDeviceBody;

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
}
