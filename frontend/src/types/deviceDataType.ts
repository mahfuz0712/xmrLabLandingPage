
export type DeviceStatus = "pending" | "approved" | "rejected";

export type DeviceDataType = {
  _id: string;
  deviceId: string;
  model: string;
  buildNumber: string;
  bkashTransactionId: string;
  bkashAmount: number;
  status: DeviceStatus;
  rejectionReason?: string;
  createdAt: string;
  owner?: { _id: string; email: string; name: string } | string;
};