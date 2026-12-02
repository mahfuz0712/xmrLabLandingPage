import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID } from "../lib/api";

type Props = {
  onCredential: (idToken: string) => void;
};

/**
 * Uses a theme-matched button to launch Google One Tap, with Google's
 * official button as a fallback when One Tap is unavailable.
 */
export default function GoogleSignInButton({ onCredential }: Props) {
  const fallbackRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [showOfficialFallback, setShowOfficialFallback] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    let cancelled = false;
    let attempts = 0;
    let timer: number | undefined;

    const tryInitialize = () => {
      if (cancelled) return;
      if (!window.google) {
        if (attempts >= 50) {
          setUnavailable(true);
          return;
        }
        attempts += 1;
        timer = window.setTimeout(tryInitialize, 100);
        return;
      }
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => onCredential(response.credential),
      });
      setReady(true);
    };

    tryInitialize();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [onCredential]);

  useEffect(() => {
    if (!showOfficialFallback || !window.google || !fallbackRef.current) return;

    window.google.accounts.id.renderButton(fallbackRef.current, {
      type: "standard",
      theme: "filled_black",
      size: "large",
      shape: "pill",
      text: "signin_with",
      width: 280,
    });
  }, [showOfficialFallback]);

  const handleSignIn = () => {
    if (!window.google) {
      setPromptError("Google Sign-In is still loading. Please try again.");
      return;
    }

    setPromptError(null);
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        setShowOfficialFallback(true);
      }
    });
  };

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="form-error">
        VITE_GOOGLE_CLIENT_ID is not configured for this build -- Sign-In can't load.
      </p>
    );
  }

  if (unavailable) {
    return (
      <p className="form-error">
        Google Sign-In couldn't load. Check your connection and refresh the page.
      </p>
    );
  }

  return (
    <>
      {!showOfficialFallback ? (
        <button
          type="button"
          className="button button-primary google-signin-trigger"
          onClick={handleSignIn}
          disabled={!ready}
        >
          {ready ? "Continue with Google" : "Loading Google Sign-In…"}
        </button>
      ) : (
        <>
          <p className="muted-heading google-signin-fallback-note">
            Google One Tap isn't available here. Use Google's standard sign-in:
          </p>
          <div ref={fallbackRef} />
        </>
      )}
      {promptError && <p className="form-error">{promptError}</p>}
    </>
  );
}
