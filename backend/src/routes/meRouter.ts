import { Router } from "express";
import { requireAuth } from "@/middlewares/authMiddleware";
import { getProfile, updateProfile } from "@/controllers/meController";

const meRouter: Router = Router();

meRouter.get("/", requireAuth, getProfile);
meRouter.put("/", requireAuth, updateProfile);

export default meRouter;
