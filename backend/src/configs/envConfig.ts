export const env = {
    brandName: process.env.BRAND_NAME || "XMR Lab",
    resendApiKey: process.env.RESEND_API_KEY || "",
    resendEmailDomain: process.env.RESEND_EMAIL_DOMAIN || "",
    redisUrl: process.env.REDIS_URL || "redis://localhost:6973",
    frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
    nodeEnv: process.env.NODE_ENV || "development",
}