import { env } from "@/configs/envConfig";
import { resend } from "@/configs/resendConfig"
import { Mailer, MailerConfig } from "nexus-backend";

const mailerConfig: MailerConfig = {
    brandName: env.brandName,
    smtpProvider: resend,
    fromEmail: env.resendEmailDomain
}

export const mailer = new Mailer(mailerConfig);