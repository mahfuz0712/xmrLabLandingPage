import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { resendSignupOtp, verifySignupOtp } from "../services/authService";
import { useAuth } from "../contexts/authContext";
import Loading from "@/components/Loading";

export default function VerifyEmail() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [searchParams] = useSearchParams();
  const [identifier, setIdentifier] = useState(searchParams.get("identifier") || "");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await verifySignupOtp(identifier.trim(), code.trim());
      if (result.twoFactorRequired) {
        navigate(`/auth/2fa?pendingToken=${encodeURIComponent(result.pendingToken)}`);
        return;
      }
      setUser(result.user);
      navigate("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify code");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setResending(true);
    setError(null);
    setMessage(null);
    try {
      const { message: msg } = await resendSignupOtp(identifier.trim());
      setMessage(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend code");
    } finally {
      setResending(false);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-card login-card">
        <h1>Verify your email</h1>
        <p className="muted-heading">
          We emailed a 6-digit code to activate your XMR ID. Enter it below.
        </p>

        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          </label>
          <label>
            Verification code
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="123456"
            />
          </label>

          {error && <p className="form-error">{error}</p>}
          {message && <p className="form-success">{message}</p>}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? (
                <Loading inline label="Verifying..." />
              ) : (
                "Verify"
              )}
            </button>
            <button type="button" className="btn-ghost" onClick={handleResend} disabled={resending}>
              {resending ? (
                <Loading inline label="Resending..." />
              ) : (
                "Resend code"
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
