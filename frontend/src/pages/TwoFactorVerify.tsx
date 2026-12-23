import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { verifyTwoFactorLogin } from "../services/authService";
import { useAuth } from "../contexts/authContext";
import Loading from "@/components/Loading";

export default function TwoFactorVerify() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [searchParams] = useSearchParams();
  const pendingToken = searchParams.get("pendingToken") || window.location.hash.replace(/^#pendingToken=/, "");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) return <Navigate to="/account" replace />;
  if (!pendingToken) return <Navigate to="/login" replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await verifyTwoFactorLogin(pendingToken, code.trim());
      if (result.twoFactorRequired) {
        // Shouldn't happen -- defensive only.
        throw new Error("Unexpected response");
      }
      setUser(result.user);
      navigate("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect code");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-card login-card">
        <h1>Two-factor verification</h1>
        <p className="muted-heading">
          Enter the 6-digit code from your authenticator app, or one of your
          backup codes.
        </p>

        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            Code
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              maxLength={12}
              required
              placeholder="123456"
              autoFocus
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? (
                <Loading inline label="Verifying..." />
              ) : (
                "Verify"
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
