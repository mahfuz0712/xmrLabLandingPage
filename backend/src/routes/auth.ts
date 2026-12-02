import { Router } from "express";
import User from "@/models/User.js";
import { verifyGoogleIdToken } from "@/utils/googleAuth.js";
import { signSession } from "@/utils/jwt.js";
import type { RequestHandler } from "express";

const router = Router();
interface GoogleAuthBody {
  idToken?: string;
}

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Shared by the website and the Android app: both obtain a Google ID token
 * via Google Sign-In, post it here, and get back our own long-lived session
 * JWT plus the user's profile. Creates the account on first sign-in.
 */
const googleSignIn: RequestHandler<
  Record<string, never>,
  unknown,
  GoogleAuthBody
> = async (req, res) => {
  try {
    const { idToken } = req.body || {};
    const info = await verifyGoogleIdToken(idToken);

    let user = await User.findOne({ googleId: info.googleId });
    if (!user) {
      user = await User.create({
        googleId: info.googleId,
        email: info.email,
        name: info.name,
        profilePic: info.profilePic,
        isAdmin: adminEmails().includes(info.email.toLowerCase()),
      });
    } else {
      // Keep name/photo fresh, and let an email added to ADMIN_EMAILS later
      // take effect on next login without a manual DB edit.
      user.name = info.name || user.name;
      user.profilePic = info.profilePic || user.profilePic;
      if (adminEmails().includes(user.email.toLowerCase())) user.isAdmin = true;
      await user.save();
    }

    const token = signSession(user);
    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        profilePic: user.profilePic,
        address: user.address,
        country: user.country,
        isAdmin: user.isAdmin,
      },
    });
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : "Google sign-in failed",
    });
  }
};
router.post("/google", googleSignIn);

export default router;
