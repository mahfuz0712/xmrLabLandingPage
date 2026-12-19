import type { UserDocument } from "@/types/userDataType";

export function toPublicUser(u: UserDocument) {
  return {
    id: u._id,
    email: u.email,
    emailVerified: u.emailVerified,
    name: u.name,
    profilePic: u.profilePic,
    address: u.address,
    billingAddress: u.billingAddress,
    country: u.country,
    phone: u.phone,
    recoveryPhone: u.recoveryPhone,
    recoveryEmail: u.recoveryEmail,
    isAdmin: u.isAdmin,
    hasGoogleAccount: Boolean(u.googleId),
    xmrId: u.xmrId || null,
    twoFactorEnabled: u.twoFactorEnabled,
  };
}
