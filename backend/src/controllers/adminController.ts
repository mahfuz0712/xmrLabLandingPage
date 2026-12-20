import type { RequestHandler } from "express";
import type { FilterQuery } from "mongoose";
import { NexusError, successResponse } from "nexus-backend";
import Device from "@/models/deviceModel";
import type { DeviceRecord, DeviceStatus } from "@/types/deviceDataType";
import { asyncHandler } from "@/utils/asyncHandler";

interface RejectDeviceBody {
  reason?: unknown;
}

// All devices, newest first, with the owning user's email/name populated so
// the admin dashboard table doesn't need a second round-trip.
export const listAllDevices: RequestHandler = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter: FilterQuery<DeviceRecord> = {};
  const validStatuses: DeviceStatus[] = ["pending", "approved", "rejected"];
  const matchedStatus =
    typeof status === "string" ? validStatuses.find((validStatus) => validStatus === status) : undefined;
  if (matchedStatus) {
    filter.status = matchedStatus;
  }
  const devices = await Device.find(filter).sort({ createdAt: -1 }).populate("owner", "email name");
  res.json(successResponse(devices));
});

export const approveDevice: RequestHandler = asyncHandler(async (req, res) => {
  const device = await Device.findById(req.params.id);
  if (!device) throw new NexusError("Device not found", 404);

  device.status = "approved";
  device.reviewedBy = req.user._id;
  device.reviewedAt = new Date();
  device.rejectionReason = "";
  await device.save();
  res.json(successResponse(device));
});

export const rejectDevice: RequestHandler<{ id: string }, unknown, RejectDeviceBody> = asyncHandler(
  async (req, res) => {
    const device = await Device.findById(req.params.id);
    if (!device) throw new NexusError("Device not found", 404);

    device.status = "rejected";
    device.reviewedBy = req.user._id;
    device.reviewedAt = new Date();
    device.rejectionReason = String(req.body?.reason || "").slice(0, 300);
    await device.save();
    res.json(successResponse(device));
  },
);
