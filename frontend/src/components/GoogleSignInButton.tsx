import { useEffect, useRef } from "react";
import { GOOGLE_CLIENT_ID } from "../lib/api";

type Props = {
  onCredential: (idToken: string) => void;
};

/**
 * Renders Google's own "Sign in with Google" button via the Identity
 * Services script tag (loaded in index.html). Polls briefly for
 * window.google since the script loads async/defer and may not be ready
 * the instant this component mounts.
 */
export default function GoogleSignInButton({ onCredential }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    let cancelled = false;
    let attempts = 0;

    const tryRender = () => {
      if (cancelled) return;
      if (!window.google || !ref.current) {
        attempts += 1;
        if (attempts < 50) setTimeout(tryRender, 100);
        return;
      }
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => onCredential(response.credential),
      });
      window.google.accounts.id.renderButton(ref.current, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text: "signin_with",
        width: 280,
      });
    };

    tryRender();
    return () => {
      cancelled = true;
    };
  }, [onCredential]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="form-error">
        VITE_GOOGLE_CLIENT_ID is not configured for this build -- Sign-In can't load.
      </p>
    );
  }

  return <div ref={ref} />;
}
