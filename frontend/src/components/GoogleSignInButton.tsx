import envConfig from "../configs/envConfig";

/**
 * Starts the backend OAuth redirect flow from an explicit user action.
 */
export default function GoogleSignInButton() {
  const handleSignIn = () => {
    window.location.assign(`${envConfig.backendURL}/api/auth/google/start`);
  };

  return (
    <button
      type="button"
      className="button button-primary google-signin-trigger"
      onClick={handleSignIn}
    >
      Sign in with Google
    </button>
  );
}
