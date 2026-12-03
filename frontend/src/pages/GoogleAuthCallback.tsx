import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { getToken, setToken } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function GoogleAuthCallback() {
  const { user, refresh } = useAuth();
  const [processing, setProcessing] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get(
      "token",
    );
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );

    if (!token) {
      setFailed(true);
      setProcessing(false);
      return () => {
        active = false;
      };
    }

    setToken(token);
    refresh().then(() => {
      if (!active) return;
      setFailed(!getToken());
      setProcessing(false);
    });

    return () => {
      active = false;
    };
  }, [refresh]);

  if (user) return <Navigate to="/account" replace />;

  return (
    <section className="container account-page">
      <div className="account-card login-card">
        <h1>{processing ? "Signing you in..." : "Sign-in did not complete"}</h1>
        {!processing && failed && (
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
