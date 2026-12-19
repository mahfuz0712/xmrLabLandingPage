import { env } from "@/configs/envConfig.js";

export type OtpEmailPurpose = "signup" | "reset_password";

export function otpEmailSubject(purpose: OtpEmailPurpose): string {
  return purpose === "signup"
    ? `Verify your XMR ID — ${env.brandName}`
    : `Reset your XMR ID password — ${env.brandName}`;
}

export function otpEmailHtml(code: string, purpose: OtpEmailPurpose): string {
  const heading = purpose === "signup" ? "Verify your XMR ID" : "Reset your XMR ID password";
  const action =
    purpose === "signup" ? "to verify your new XMR ID account" : "to reset your XMR ID password";

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#0b0b0f;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0f;padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#15151c;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background:#f97316;padding:20px 32px;">
                <span style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.5px;">${env.brandName}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="color:#ffffff;font-size:20px;margin:0 0 12px;">${heading}</h1>
                <p style="color:#aeb0bd;font-size:14px;line-height:1.6;margin:0 0 24px;">
                  Use the code below ${action}. It expires in 10 minutes.
                </p>
                <div style="background:#0b0b0f;border:1px solid #2a2a35;border-radius:8px;padding:18px;text-align:center;margin-bottom:24px;">
                  <span style="color:#f97316;font-size:32px;font-weight:700;letter-spacing:8px;">${code}</span>
                </div>
                <p style="color:#6b6d7a;font-size:12px;line-height:1.6;margin:0;">
                  If you did not request this, you can safely ignore this email — your account is still secure.
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#0b0b0f;padding:16px 32px;">
                <p style="color:#4d4f59;font-size:11px;margin:0;">&copy; ${new Date().getFullYear()} ${env.brandName}. All rights reserved.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
