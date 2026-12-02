import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import meRoutes from "./routes/me.js";
import devicesRoutes from "./routes/devices.js";
import adminRoutes from "./routes/admin.js";
import activationRoutes from "./routes/activation.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // No Origin header at all means a non-browser client (the Android
      // app, curl, server-to-server) -- always allow those. A browser
      // origin must be on the allowlist.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed`));
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/healthz", (req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/devices", devicesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/activation", activationRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const port = process.env.PORT || 4000;

connectDb()
  .then(() => {
    app.listen(port, () => console.log(`[xmr-lab-backend] listening on :${port}`));
  })
  .catch((err) => {
    console.error("[xmr-lab-backend] failed to start:", err);
    process.exit(1);
  });
