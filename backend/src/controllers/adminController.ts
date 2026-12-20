import type { Request, Response } from "express";
import type { FilterQuery } from "mongoose";
import { NexusError, successResponse } from "nexus-backend";
import Device from "@/models/deviceModel";
import type { DeviceRecord, DeviceStatus } from "@/types/deviceDataType";

interface RejectDeviceBody {
  reason?: unknown;
}

// All devices, newest first, with the owning user's email/name populated so
// the admin dashboard table doesn't need a second round-trip.
export async function listAllDevices(req: Request, res: Response) {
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
}

export async function approveDevice(req: Request, res: Response) {
  const device = await Device.findById(req.params.id);
  if (!device) throw new NexusError("Device not found", 404);

  device.status = "approved";
  device.reviewedBy = req.user._id;
  device.reviewedAt = new Date();
  device.rejectionReason = "";
  await device.save();
  res.json(successResponse(device));
}

export async function rejectDevice(req: Request, res: Response) {
  const body = (req.body || {}) as RejectDeviceBody;
  const device = await Device.findById(req.params.id);
  if (!device) throw new NexusError("Device not found", 404);

  device.status = "rejected";
  device.reviewedBy = req.user._id;
  device.reviewedAt = new Date();
  device.rejectionReason = String(body.reason || "").slice(0, 300);
  await device.save();
  res.json(successResponse(device));
}
