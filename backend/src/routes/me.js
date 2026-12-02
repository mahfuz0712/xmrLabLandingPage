import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, (req, res) => {
  const u = req.user;
  res.json({
    id: u._id,
    email: u.email,
    name: u.name,
    profilePic: u.profilePic,
    address: u.address,
    country: u.country,
    isAdmin: u.isAdmin,
  });
});

router.put("/", requireAuth, async (req, res) => {
  const { name, profilePic, address, country } = req.body || {};
  const u = req.user;
  if (typeof name === "string") u.name = name.slice(0, 120);
  if (typeof profilePic === "string") u.profilePic = profilePic.slice(0, 2000);
  if (typeof address === "string") u.address = address.slice(0, 500);
  if (typeof country === "string") u.country = country.slice(0, 120);
  await u.save();
  res.json({
    id: u._id,
    email: u.email,
    name: u.name,
    profilePic: u.profilePic,
    address: u.address,
    country: u.country,
    isAdmin: u.isAdmin,
  });
});

export default router;
