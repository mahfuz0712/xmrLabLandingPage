import "dotenv/config";
import dns from "node:dns";
dns.setServers(["1.1.1.1", "8.8.8.8"]);
import { connectMongoDB } from "nexus-backend";
import { mongoConfig } from "@/configs/dbConfig";
import { connectRedis } from "@/configs/redisConfig";
import app from "@/server";

const port = Number(process.env.PORT ?? 5000);

(async () => {
  try {
    const isConnected = await connectMongoDB(mongoConfig);
    if (!isConnected) {
      console.error("Database connection failed. Exiting...");
      process.exit(1);
    }
    await connectRedis();
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
})();


