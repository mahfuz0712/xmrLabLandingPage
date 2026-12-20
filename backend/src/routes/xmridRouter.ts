import { Router } from "express";
import {
  forgotPassword,
  login,
  resendSignupOtp,
  resetPassword,
  signup,
  verifySignup,
} from "@/controllers/xmridController";

const xmridRouter: Router = Router();

xmridRouter.post("/xmrid/signup", signup);
xmridRouter.post("/xmrid/verify-signup", verifySignup);
xmridRouter.post("/xmrid/resend-otp", resendSignupOtp);
xmridRouter.post("/xmrid/login", login);
xmridRouter.post("/forgot-password", forgotPassword);
xmridRouter.post("/reset-password", resetPassword);

export default xmridRouter;
