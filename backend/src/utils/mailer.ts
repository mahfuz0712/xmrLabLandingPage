import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

let transporter: Transporter | null | undefined; // undefined = not checked yet

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    transporter = null;
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transporter;
}

/**
 * Sends an email, or -- if SMTP_* env vars are not configured -- logs it to
 * the server console instead of throwing. This keeps local development and
 * first deploys working before SMTP is set up, but it means OTP emails
 * silently never reach real users until SMTP_HOST/SMTP_PORT/SMTP_USER/
 * SMTP_PASS/SMTP_FROM are set (see backend/README.md).
 */
export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const client = getTransporter();
  if (!client) {
    console.warn(
      `[mailer] SMTP is not configured -- would have sent to ${to}: "${subject}"\n${text}`,
    );
    return;
  }

  await client.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });
}

export function sendOtpEmail(to: string, code: string, purpose: "signup" | "reset_password") {
  const subject =
    purpose === "signup"
      ? "Verify your XMR ID — XMR Lab"
      : "Reset your XMR ID password — XMR Lab";
  const action = purpose === "signup" ? "verify your new XMR ID account" : "reset your XMR ID password";
  const text =
    `Your XMR Lab verification code is: ${code}\n\n` +
    `Use this code to ${action}. It expires in 10 minutes.\n\n` +
    `If you did not request this, you can safely ignore this email.`;
  return sendMail(to, subject, text);
}
