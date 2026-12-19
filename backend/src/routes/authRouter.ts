import { Router } from "express";
import { requireAuth } from "@/middlewares/authMiddleware";
import {startGoogleOAuth, finishGoogleOAuth, googleSignIn, refresh, logout, logoutAll, listSessions, deleteSession, completeLogin} from "@/controllers/authController";

const authRouter: Router = Router();

authRouter.get("/google/start", startGoogleOAuth);
authRouter.get("/google/callback", finishGoogleOAuth);
authRouter.post("/google", googleSignIn);

authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.post("/logout-all", requireAuth, logoutAll);
authRouter.get("/sessions", requireAuth, listSessions);
authRouter.delete("/sessions/:id", requireAuth, deleteSession);

export { completeLogin };
export default authRouter;
