import { Types } from "mongoose";
export type DeviceStatus = "pending" | "approved" | "rejected";

export interface DeviceRecord {
  owner: Types.ObjectId;
  deviceId: string;
  model: string;
  buildNumber: string;
  bkashTransactionId: string;
  bkashAmount: number;
  status: DeviceStatus;
  reviewedBy: Types.ObjectId | null;
  reviewedAt: Date | null;
  rejectionReason: string;
}