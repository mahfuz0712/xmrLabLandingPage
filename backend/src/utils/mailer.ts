import { mailer } from "@/configs/mailerConfig";
import { otpEmailHtml, otpEmailSubject } from "@/templates/otpEmail";
import type { OtpEmailPurpose } from "@/templates/otpEmail";

/**
 * Sends the OTP email for signup verification or password reset, via the
 * shared nexus-backend Mailer (Resend underneath, configured in
 * @/configs/mailerConfig.ts). Throws if the provider reports a failure, so
 * route handlers can surface a 500 the same way the old SMTP-based sender
 * used to on a transport error.
 *
 * As of nexus-backend 1.1.6, sendMail() resolves to the provider's own
 * failure reason (e.g. "The xmrlab.com domain is not verified") instead of
 * just a boolean -- that real reason is what this throws, not a guessed or
 * hardcoded string, so it reaches the StatusModal as-is.
 */
export async function sendOtpEmail(to: string, code: string, purpose: OtpEmailPurpose): Promise<void> {
  const result = await mailer.sendMail({
    to,
    subject: otpEmailSubject(purpose),
    body: otpEmailHtml(code, purpose),
  });
  if (!result.ok) {
    throw new Error(result.error ?? "Could not send the verification email. Please try again.");
  }
}
