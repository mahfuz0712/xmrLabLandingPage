import "dotenv/config";
import { connectDb } from "@/configs/dbConfig";
import app from "@/server";

const port = Number(process.env.PORT ?? 5000);

const start = async () => {
  try {
    await connectDb();

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
};

start();
