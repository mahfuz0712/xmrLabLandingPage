import { Router } from "express";
import { requireAdmin, requireAuth } from "@/middlewares/authMiddleware";
import { approveDevice, listAllDevices, rejectDevice } from "@/controllers/adminController";

const adminRouter: Router = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get("/devices", listAllDevices);
adminRouter.post("/devices/:id/approve", approveDevice);
adminRouter.post("/devices/:id/reject", rejectDevice);

export default adminRouter;
