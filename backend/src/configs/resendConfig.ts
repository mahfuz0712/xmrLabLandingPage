import { env } from "@/configs/envConfig";
import { Resend } from "resend";

export const resend = new Resend(env.resendApiKey);