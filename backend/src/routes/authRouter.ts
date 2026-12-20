import { Router } from "express";
import { requireAuth } from "@/middlewares/authMiddleware";
import {
  startGoogleOAuth,
  finishGoogleOAuth,
  googleSignIn,
  refresh,
  logout,
  logoutAll,
  listSessions,
  deleteSession,
  signup,
  verifySignup,
  resendSignupOtp,
  login,
  forgotPassword,
  resetPassword,
} from "@/controllers/authController";

const authRouter: Router = Router();

authRouter.get("/google/start", startGoogleOAuth);
authRouter.get("/google/callback", finishGoogleOAuth);
authRouter.post("/google", googleSignIn);

authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.post("/logout-all", requireAuth, logoutAll);
authRouter.get("/sessions", requireAuth, listSessions);
authRouter.delete("/sessions/:id", requireAuth, deleteSession);

// XMR ID (email + password) accounts
authRouter.post("/xmrid/signup", signup);
authRouter.post("/xmrid/verify-signup", verifySignup);
authRouter.post("/xmrid/resend-otp", resendSignupOtp);
authRouter.post("/xmrid/login", login);
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/reset-password", resetPassword);

export default authRouter;
