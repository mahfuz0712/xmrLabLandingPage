export type UserDataType = {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string;
  profilePic: string;
  address: string;
  billingAddress: string;
  country: string;
  phone: string;
  recoveryPhone: string;
  recoveryEmail: string;
  isAdmin: boolean;
  hasGoogleAccount: boolean;
  xmrId: string | null;
  twoFactorEnabled: boolean;
};