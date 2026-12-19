import { Router } from "express";
import { requireAuth } from "@/middlewares/authMiddleware.js";
import { toPublicUser } from "@/utils/userView.js";
import type { RequestHandler } from "express";

const router = Router();

interface UpdateProfileBody {
  name?: unknown;
  profilePic?: unknown;
  address?: unknown;
  billingAddress?: unknown;
  country?: unknown;
  phone?: unknown;
  recoveryPhone?: unknown;
  recoveryEmail?: unknown;
}

function str(value: unknown, max: number): string | undefined {
  return typeof value === "string" ? value.trim().slice(0, max) : undefined;
}

const getProfile: RequestHandler = (req, res) => {
  res.json(toPublicUser(req.user));
};
router.get("/", requireAuth, getProfile);

const updateProfile: RequestHandler<Record<string, never>, unknown, UpdateProfileBody> = async (
  req,
  res,
) => {
  const body = req.body || {};
  const u = req.user;

  const name = str(body.name, 120);
  const profilePic = str(body.profilePic, 2000);
  const address = str(body.address, 500);
  const billingAddress = str(body.billingAddress, 500);
  const country = str(body.country, 120);
  const phone = str(body.phone, 40);
  const recoveryPhone = str(body.recoveryPhone, 40);
  const recoveryEmail = str(body.recoveryEmail, 200);

  if (name !== undefined) u.name = name;
  if (profilePic !== undefined) u.profilePic = profilePic;
  if (address !== undefined) u.address = address;
  if (billingAddress !== undefined) u.billingAddress = billingAddress;
  if (country !== undefined) u.country = country;
  if (phone !== undefined) u.phone = phone;
  if (recoveryPhone !== undefined) u.recoveryPhone = recoveryPhone;
  if (recoveryEmail !== undefined) u.recoveryEmail = recoveryEmail.toLowerCase();

  await u.save();
  res.json(toPublicUser(u));
};
router.put("/", requireAuth, updateProfile);

export default router;
