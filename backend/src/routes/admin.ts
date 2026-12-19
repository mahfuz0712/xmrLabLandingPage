import { Router } from "express";
import Device from "@/models/deviceModel";
import { requireAuth, requireAdmin } from "@/middlewares/authMiddleware";
import type { RequestHandler, RequestHandler as ExpressRequestHandler } from "express";
import type { FilterQuery } from "mongoose";
import type { DeviceRecord, DeviceStatus } from "@/types/deviceDataType";

const router = Router();

router.use(requireAuth, requireAdmin);
interface RejectDeviceBody {
  reason?: unknown;
}

// All devices, newest first, with the owning user's email/name populated so
// the admin dashboard table doesn't need a second round-trip.
const listAllDevices: RequestHandler = async (req, res) => {
  const { status } = req.query;
  const filter: FilterQuery<DeviceRecord> = {};
  const validStatuses: DeviceStatus[] = ["pending", "approved", "rejected"];
  const matchedStatus =
    typeof status === "string"
      ? validStatuses.find((validStatus) => validStatus === status)
      : undefined;
  if (matchedStatus) {
    filter.status = matchedStatus;
  }
  const devices = await Device.find(filter)
    .sort({ createdAt: -1 })
    .populate("owner", "email name");
  res.json(devices);
};
router.get("/devices", listAllDevices);

const approveDevice: RequestHandler = async (req, res) => {
  const device = await Device.findById(req.params.id);
  if (!device) return res.status(404).json({ error: "Device not found" });

  device.status = "approved";
  device.reviewedBy = req.user._id;
  device.reviewedAt = new Date();
  device.rejectionReason = "";
  await device.save();
  res.json(device);
};
router.post("/devices/:id/approve", approveDevice);

const rejectDevice: ExpressRequestHandler<
  { id: string },
  unknown,
  RejectDeviceBody
> = async (req, res) => {
  const device = await Device.findById(req.params.id);
  if (!device) return res.status(404).json({ error: "Device not found" });

  device.status = "rejected";
  device.reviewedBy = req.user._id;
  device.reviewedAt = new Date();
  device.rejectionReason = String(req.body?.reason || "").slice(0, 300);
  await device.save();
  res.json(device);
};
router.post("/devices/:id/reject", rejectDevice);

export default router;
