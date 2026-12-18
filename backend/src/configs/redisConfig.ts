import { createClient} from "redis";
import { env } from "@/configs/envConfig";

const redisUrl = env.redisUrl || "redis://localhost:6973";

if (!redisUrl) {
  throw new Error("REDIS_URL is not defined in the environment variables.");
}

const KEY_PREFIX = "xmrlab:";
const redisRawClient = createClient({
  url: env.redisUrl,
  socket: {
    reconnectStrategy: (retries) => {
      console.log(
        `Redis connection lost. Attempting to reconnect... (Attempt ${retries})`,
      );
      return Math.min(retries * 100, 3000); // Exponential backoff with a max delay of 3 seconds
    },
  },
});


redisRawClient.on("error", (err) => {
  console.error("Redis Client Error", err);
});

redisRawClient.on("connect", () => {
  console.log("Redis client connected successfully.");
});

redisRawClient.on("reconnecting", () => {
  console.log("Redis client is reconnecting.");
});

export const connectRedis = async () => {
    try {
        await redisRawClient.connect();
    } catch (error) {
        console.error("Failed to connect Redis:", error);
        process.exit(1);
    }
};

export const redisClient = {
    get: async (key: string) => {
        return await redisRawClient.get(`${KEY_PREFIX}${key}`);
    },
  // SET method automatically adds prefix
  set: async (key: string, value: string, options?: any) => {
    return await redisRawClient.set(`${KEY_PREFIX}${key}`, value, options);
  },

  // DEL method automatically adds prefix
  del: async (key: string) => {
    return await redisRawClient.del(`${KEY_PREFIX}${key}`);
  },

  // (Optional) Expose the raw client just in case you ever need it
  raw: redisRawClient
}
