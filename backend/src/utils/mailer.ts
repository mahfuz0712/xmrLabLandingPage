import { mailer } from "@/configs/mailerConfig.js";
import { otpEmailHtml, otpEmailSubject } from "@/templates/otpEmail.js";
import type { OtpEmailPurpose } from "@/templates/otpEmail.js";

/**
 * Sends the OTP email for signup verification or password reset, via the
 * shared nexus-backend Mailer (Resend underneath, configured in
 * @/configs/mailerConfig.ts). Throws if the provider reports a failure, so
 * route handlers can surface a 500 the same way the old SMTP-based sender
 * used to on a transport error.
 */
export async function sendOtpEmail(to: string, code: string, purpose: OtpEmailPurpose): Promise<void> {
  const ok = await mailer.sendMail({
    to,
    subject: otpEmailSubject(purpose),
    body: otpEmailHtml(code, purpose),
  });
  if (!ok) throw new Error("Could not send the verification email. Please try again.");
}
