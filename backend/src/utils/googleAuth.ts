import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client();

export interface GoogleUserInfo {
  googleId: string;
  email: string;
  name: string;
  profilePic: string;
}

/**
 * Verifies an ID token from the website's OAuth redirect flow or the Android
 * app's Google Sign-In SDK (configured with GOOGLE_WEB_CLIENT_ID as its
 * requestIdToken "server client id"). Both use the same Web client ID.
 *
 * Throws if the token is missing, expired, or signed for a different
 * client ID.
 */
export async function verifyGoogleIdToken(
  idToken: string | undefined,
): Promise<GoogleUserInfo> {
  const audience = process.env.GOOGLE_WEB_CLIENT_ID;
  if (!audience) {
    throw new Error("GOOGLE_WEB_CLIENT_ID is not set (see backend/.env.example)");
  }
  if (!idToken) {
    throw new Error("Missing Google ID token");
  }

  const ticket = await client.verifyIdToken({ idToken, audience });
  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new Error("Google ID token payload is missing required fields");
  }
  if (!payload.email_verified) {
    throw new Error("Google account email is not verified");
  }

  return {
    googleId: payload.sub,
    email: payload.email,
    name: payload.name || "",
    profilePic: payload.picture || "",
  };
}
