import { Router } from "express";
import Device from "../models/Device.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireAdmin);

// All devices, newest first, with the owning user's email/name populated so
// the admin dashboard table doesn't need a second round-trip.
router.get("/devices", async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && ["pending", "approved", "rejected"].includes(status)) {
    filter.status = status;
  }
  const devices = await Device.find(filter)
    .sort({ createdAt: -1 })
    .populate("owner", "email name");
  res.json(devices);
});

router.post("/devices/:id/approve", async (req, res) => {
  const device = await Device.findById(req.params.id);
  if (!device) return res.status(404).json({ error: "Device not found" });

  device.status = "approved";
  device.reviewedBy = req.user._id;
  device.reviewedAt = new Date();
  device.rejectionReason = "";
  await device.save();
  res.json(device);
});

router.post("/devices/:id/reject", async (req, res) => {
  const device = await Device.findById(req.params.id);
  if (!device) return res.status(404).json({ error: "Device not found" });

  device.status = "rejected";
  device.reviewedBy = req.user._id;
  device.reviewedAt = new Date();
  device.rejectionReason = String(req.body?.reason || "").slice(0, 300);
  await device.save();
  res.json(device);
});

export default router;
