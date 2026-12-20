import { Router } from "express";
import { requireAuth } from "@/middlewares/authMiddleware";
import { disable, enable, setup, verifyLogin } from "@/controllers/twoFactorController";

const twoFactorRouter: Router = Router();

twoFactorRouter.post("/2fa/setup", requireAuth, setup);
twoFactorRouter.post("/2fa/enable", requireAuth, enable);
twoFactorRouter.post("/2fa/disable", requireAuth, disable);
twoFactorRouter.post("/2fa/verify-login", verifyLogin);

export default twoFactorRouter;
