import { Router } from "express";
import Device from "@/models/Device.js";
import { requireAuth } from "@/middlewares/authMiddleware.js";
import type { RequestHandler } from "express";

const router = Router();

const ACTIVATION_FEE_BDT = 400;
interface RegisterDeviceBody {
  deviceId?: unknown;
  model?: unknown;
  buildNumber?: unknown;
  bkashTransactionId?: unknown;
}

const listDevices: RequestHandler = async (req, res) => {
  const devices = await Device.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(devices);
};
router.get("/", requireAuth, listDevices);

const registerDevice: RequestHandler<
  Record<string, never>,
  unknown,
  RegisterDeviceBody
> = async (req, res) => {
  try {
    const { deviceId, model, buildNumber, bkashTransactionId } = req.body || {};

    if (!deviceId || !model || !buildNumber || !bkashTransactionId) {
      return res.status(400).json({
        error: "deviceId, model, buildNumber and bkashTransactionId are all required",
      });
    }

    const device = await Device.create({
      owner: req.user._id,
      deviceId: String(deviceId).trim(),
      model: String(model).trim(),
      buildNumber: String(buildNumber).trim(),
      bkashTransactionId: String(bkashTransactionId).trim(),
      bkashAmount: ACTIVATION_FEE_BDT,
      status: "pending",
    });

    res.status(201).json(device);
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === 11000
    ) {
      return res.status(409).json({
        error: "This device is already registered (to you or another account). Contact support if this is a mistake.",
      });
    }
    res.status(500).json({ error: "Could not add device" });
  }
};
router.post("/", requireAuth, registerDevice);

export default router;
