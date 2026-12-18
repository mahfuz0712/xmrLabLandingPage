import "dotenv/config";
import dns from "node:dns";
dns.setServers(["1.1.1.1", "8.8.8.8"]);
import { connectDb } from "@/configs/dbConfig";
import { connectRedis } from "@/configs/redisConfig";
import app from "@/server";

const port = Number(process.env.PORT ?? 5000);

(async () => {
  try {
    await connectDb();
    await connectRedis();
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
})();


