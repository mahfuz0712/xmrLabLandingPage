import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { forgotPassword } from "../services/authService";
import Loading from "@/components/Loading";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { message: msg } = await forgotPassword(identifier.trim());
      setMessage(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request a reset code");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-card login-card">
        <h1>Forgot your password?</h1>
        <p className="muted-heading">
          Enter your XMR ID or email. If an XMR ID account exists, we'll email
          a reset code to its recovery address.
        </p>

        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            XMR ID or email
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          </label>

          {error && <p className="form-error">{error}</p>}
          {message && <p className="form-success">{message}</p>}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? (
                <Loading inline label="Sending..." />
              ) : (
                "Send reset code"
              )}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => navigate(`/reset-password?identifier=${encodeURIComponent(identifier.trim())}`)}
            >
              I already have a code
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
