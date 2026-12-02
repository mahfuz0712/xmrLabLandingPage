import "dotenv/config";
import { connectMongoDB } from "nexus-backend";
import app from "@/server";

const port = Number(process.env.PORT ?? 5000);

const start = async () => {
  try {
    const connection = await connectMongoDB({
      subDomain: process.env.DB_SUBDOMAIN!,
      userName: process.env.DB_USERNAME!,
      password: process.env.DB_PASSWORD!,
      cluster: process.env.DB_CLUSTER!,
      dbName: process.env.DB_NAME!,
    });

    if (!connection) {
      console.error("Database connection failed. Server was not started.");
      process.exit(1);
    }

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
};

start();