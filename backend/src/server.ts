// src/server.ts
import cors from "cors";
import type { Application } from "express";
import { errorMiddleware } from "nexus-backend";
import express from "express";

const app: Application = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed`));
    },
  }),
);

import authRoutes from "@/routes/auth";
import meRoutes from "@/routes/me";
import devicesRoutes from "@/routes/devices";
import adminRoutes from "@/routes/admin";
import activationRoutes from "@/routes/activation";
app.get("/healthz", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/devices", devicesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/activation", activationRoutes);

app.use(errorMiddleware);

export default app;
