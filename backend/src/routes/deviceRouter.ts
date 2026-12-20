import { Router } from "express";
import { requireAuth } from "@/middlewares/authMiddleware";
import { listDevices, registerDevice } from "@/controllers/deviceController";

const deviceRouter: Router = Router();

deviceRouter.get("/", requireAuth, listDevices);
deviceRouter.post("/", requireAuth, registerDevice);

export default deviceRouter;
