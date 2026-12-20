// src/server.ts
import cors from "cors";
import type { Application, Request, Response, NextFunction } from "express";
import { errorMiddleware } from "nexus-backend";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "@/configs/envConfig";
import morgan from "morgan";
import path from "path";

const app: Application = express();
app.set("trust proxy", 1);
app.disable("etag");
app.use(helmet());

const allowedOrigins = (env.frontendUrl || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed`));
    },
  }),
);


if (env.nodeEnv !== "production") app.use(morgan("dev"));
app.use(express.static(path.join(__dirname, "..", "public")));
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

app.use((_: Request, res: Response, next: NextFunction) => {
  res.set("Cache-Control", "no-store");
  next();
});

import authRoutes from "@/routes/authRouter";
import xmridRoutes from "@/routes/xmridRouter";
import twoFactorRoutes from "@/routes/twoFactorRouter";
import meRoutes from "@/routes/meRouter";
import devicesRoutes from "@/routes/deviceRouter";
import adminRoutes from "@/routes/adminRouter";
import activationRoutes from "@/routes/activationRouter";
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
