import { useCallback } from "react";
import { Navigate, useLocation } from "react-router-dom";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { useAuth } from "../lib/auth";

export default function Login() {
  const { user, loading, error, signInWithGoogleToken } = useAuth();
  const location = useLocation();

  const handleCredential = useCallback(
    (idToken: string) => {
      signInWithGoogleToken(idToken).catch(() => {
        /* error is surfaced via auth state */
      });
    },
    [signInWithGoogleToken],
  );

  if (loading) return null;

  if (user) {
    const from = (location.state as { from?: string } | null)?.from || "/account";
    return <Navigate to={from} replace />;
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
          Sign in with the same Google account you'll use to sign in from the
          app on your device.
        </p>
        <div className="login-button-wrap">
          <GoogleSignInButton onCredential={handleCredential} />
        </div>
        {error && <p className="form-error">{error}</p>}
      </div>
    </section>
  );
}
