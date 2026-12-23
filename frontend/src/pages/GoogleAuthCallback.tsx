import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { setAccessToken } from "../store/authStore";
import { useAuth } from "../contexts/authContext";
import Loading from "@/components/Loading";

export default function GoogleAuthCallback() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("token");
    const pendingToken = params.get("pendingToken");
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );

    if (pendingToken) {
      // This account has two-factor authentication enabled -- the Google
      // sign-in itself succeeded, but a TOTP/backup code is still needed.
      navigate(`/auth/2fa?pendingToken=${encodeURIComponent(pendingToken)}`, { replace: true });
      return () => {
        active = false;
      };
    }

    if (!token) {
      setFailed(true);
      setProcessing(false);
      return () => {
        active = false;
      };
    }

    setAccessToken(token);
    refresh().then(() => {
      if (!active) return;
      setProcessing(false);
    });

    return () => {
      active = false;
    };
  }, [refresh, navigate]);

  if (user) return <Navigate to="/account" replace />;
  if (processing) return <Loading label="Signing you in..." />;

  return (
    <section className="container account-page">
      <div className="account-card login-card">
        <h1>Sign-in did not complete</h1>
        {failed && (
          <>
            <p className="muted-heading">
              Google sign-in could not be completed. Please try again.
            </p>
            <Link className="button button-primary" to="/login">
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
