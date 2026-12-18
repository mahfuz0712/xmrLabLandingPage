import type { UserDataType } from "./userDataType";

export type SessionInfo = {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
};

export type AuthSession = {
  twoFactorRequired: false;
  accessToken: string;
  refreshToken?: string;
  user: UserDataType;
};

export type LoginResult = AuthSession | { twoFactorRequired: true; pendingToken: string };

