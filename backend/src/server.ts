import "dotenv/config";
import cors from "cors";
import express from "express";
import type { ErrorRequestHandler } from "express";
import authRoutes from "@/routes/auth.js";
import meRoutes from "@/routes/me.js";
import devicesRoutes from "@/routes/devices.js";
import adminRoutes from "@/routes/admin.js";
import activationRoutes from "@/routes/activation.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed`));
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/healthz", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/devices", devicesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/activation", activationRoutes);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};
app.use(errorHandler);

export default app;