import { env } from "@/configs/envConfig";
import { resend } from "@/configs/resendConfig"
import { Mailer, MailerConfig } from "nexus-backend";

// RESEND_EMAIL_DOMAIN is a verified SENDING DOMAIN (e.g. "xmrlab.com"), not a
// full mailbox address. nexus-backend's Mailer sends `from: "<brand> <fromEmail>"`
// as-is, and Resend rejects a bare domain there (no local part) -- every OTP
// email was failing because of this, which is what made XMR ID signup 500.
// Build a real mailbox address under that domain, unless one was already given.
const fromEmail = env.resendEmailDomain.includes("@")
    ? env.resendEmailDomain
    : `no-reply@${env.resendEmailDomain}`;

const mailerConfig: MailerConfig = {
    brandName: env.brandName,
    smtpProvider: resend,
    fromEmail,
}

export const mailer = new Mailer(mailerConfig);