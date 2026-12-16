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
    // Required for the refresh-token cookie: it's set by the backend and
    // read back on later cross-origin requests from the frontend, which
    // only works with an explicit (non-wildcard) origin + credentials.
    credentials: true,
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed`));
    },
  }),
);

import authRoutes from "@/routes/auth";
import xmridRoutes from "@/routes/xmrid";
import twoFactorRoutes from "@/routes/twofactor";
import meRoutes from "@/routes/me";
import devicesRoutes from "@/routes/devices";
import adminRoutes from "@/routes/admin";
import activationRoutes from "@/routes/activation";
app.get("/healthz", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/auth", xmridRoutes);
app.use("/api/auth", twoFactorRoutes);
app.use("/api/me", meRoutes);
app.use("/api/devices", devicesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/activation", activationRoutes);

app.use(errorMiddleware);

export default app;
