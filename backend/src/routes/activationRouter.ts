import { Router } from "express";
import { requireAuth } from "@/middlewares/authMiddleware";
import { checkActivation } from "@/controllers/activationController";

const activationRouter: Router = Router();

activationRouter.post("/check", requireAuth, checkActivation);

export default activationRouter;
