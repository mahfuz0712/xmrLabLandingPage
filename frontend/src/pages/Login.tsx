import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import GoogleSignInButton from "../components/GoogleSignInButton";
import Loading from "@/components/Loading";
import { xmrIdLogIn } from "../services/authService";
import { useAuth } from "../contexts/authContext";
import { errorMessage, useStatusModal } from "@/contexts/statusModalContext";

export default function Login() {
  const { user, loading, setUser } = useAuth();
  const { showError } = useStatusModal();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const googleAuthError = params.has("googleAuthError");
  const passwordReset = params.has("passwordReset");

  const [xmrId, setXmrId] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loading label="Checking your session..." />;

  if (user) {
    const from = (location.state as { from?: string } | null)?.from || "/account";
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await xmrIdLogIn(xmrId.trim(), password);
      if (result.twoFactorRequired) {
        navigate(`/auth/2fa?pendingToken=${encodeURIComponent(result.pendingToken)}`);
        return;
      }
      setUser(result.user);
      navigate("/account");
    } catch (err) {
      // Real backend message -- e.g. "Incorrect XMR ID/email or password",
      // or "Your email isn't verified yet..." from NexusError, not a
      // hardcoded "Sign-in failed" unless the error truly carries nothing.
      showError(errorMessage(err, "Sign-in failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-card login-card">
        <div className="section-label">
          <span />
          ACCOUNT
        </div>
        <h1>Sign in to XMR Lab</h1>
        <p className="muted-heading">
          Sign in with the same account you'll use from the app on your
          device.
        </p>
        <div className="login-button-wrap">
          <GoogleSignInButton />
        </div>
        {googleAuthError && (
          <p className="form-error">
            Google sign-in could not be completed. Please try again.
          </p>
        )}

        <div className="login-divider">or sign in with your XMR ID</div>

        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            XMR ID or email
            <input value={xmrId} onChange={(e) => setXmrId(e.target.value)} required />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {passwordReset && <p className="form-success">Password updated. Please sign in.</p>}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? (
                <Loading inline label="Signing in..." />
              ) : (
                "Sign in with XMR ID"
              )}
            </button>
          </div>
        </form>

        <p className="muted-heading login-links">
          <Link to="/forgot-password">Forgot password?</Link>
          {" · "}
          <Link to="/signup">Create an XMR ID</Link>
        </p>
      </div>
    </section>
  );
}
