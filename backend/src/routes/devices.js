import { Router } from "express";
import Device from "../models/Device.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const ACTIVATION_FEE_BDT = 400;

router.get("/", requireAuth, async (req, res) => {
  const devices = await Device.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json(devices);
});

router.post("/", requireAuth, async (req, res) => {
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
    if (err?.code === 11000) {
      return res.status(409).json({
        error: "This device is already registered (to you or another account). Contact support if this is a mistake.",
      });
    }
    res.status(500).json({ error: "Could not add device" });
  }
});

export default router;
