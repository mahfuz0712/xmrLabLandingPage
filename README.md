# XMR Lab Website and Activation API

This repository contains the XMR Lab landing page, account/device portal, and
the API used by the website and Android app. This root README is the project
maintenance guide; there are no separate frontend or backend READMEs.

## Project layout

### Frontend (`frontend/`)

- `src/App.tsx` - page routes, site header/footer, landing page, and documentation.
- `src/pages/Login.tsx` and `src/components/GoogleSignInButton.tsx` - sign-in
  page offering both "Sign in with Google" (backend redirect flow) and "Sign
  in with XMR ID" (email/password account).
- `src/pages/GoogleAuthCallback.tsx` - receives the backend's access token
  after Google redirects back (or a 2FA pending token), then loads the
  signed-in user.
- `src/pages/SignUp.tsx`, `VerifyEmail.tsx` - create an XMR ID account and
  confirm it with the emailed OTP.
- `src/pages/ForgotPassword.tsx`, `ResetPassword.tsx` - XMR ID password
  recovery via an emailed OTP.
- `src/pages/TwoFactorVerify.tsx` - second login step (TOTP code or backup
  code) for accounts with 2FA enabled.
- `src/pages/Sessions.tsx` - "logged in devices" list (from Account), with
  per-device sign-out and "log out everywhere".
- `src/lib/auth.tsx` - shared authentication state. The access token lives
  only in memory (a module-level variable), never in `localStorage`; a silent
  refresh runs once on page load using the httpOnly refresh-token cookie.
- `src/lib/api.ts` - API base URL, the in-memory access token, a `fetchApi`
  wrapper that retries once after a silent refresh on `401`, and the frontend
  API functions.
- `src/pages/Account.tsx`, `Devices.tsx`, and `Admin.tsx` - account/profile
  (including the 2FA setup card), device registration, and admin approval
  screens.
- `src/components/RequireAuth.tsx` - protects signed-in and admin-only pages.
- `src/components/SiteLayout.tsx` - shared header and footer (the footer
  carries the XMR Electronics logo).
- `src/styles.css` and `src/account.css` - global/site and account-page styles.
- `index.html` - page metadata and frontend entry point.

### Backend (`backend/`)

- `src/index.ts` - loads environment variables, connects to MongoDB, and starts
  the HTTP server.
- `src/server.ts` - configures JSON parsing and CORS (with `credentials: true`
  for the refresh-token cookie), mounts API routes, and exposes `/healthz`.
- `src/routes/auth.ts` - Google sign-in (redirect flow and Android ID-token
  flow), token refresh, logout, logout-everywhere, and the sessions list.
- `src/routes/xmrid.ts` - XMR ID signup, email OTP verification, XMR ID
  login, forgot/reset password.
- `src/routes/twofactor.ts` - TOTP 2FA setup/enable/disable and the second
  login step.
- `src/routes/me.ts`, `devices.ts`, `admin.ts`, `activation.ts` - profile,
  device registration, admin approval, and the Android activation check.
- `src/middlewares/auth.ts` - checks access-token JWTs and admin permissions.
- `src/models/User.ts`, `Session.ts`, `OtpCode.ts`, `Device.ts` - MongoDB
  data models. `Session` is one row per logged-in device/browser (refresh
  token, user agent, IP, timestamps); `OtpCode` is short-lived email codes
  for signup verification and password reset.
- `src/utils/googleAuth.ts` - verifies Google's ID tokens.
- `src/utils/jwt.ts` - signs/verifies short-lived access tokens and 2FA
  pending tokens.
- `src/utils/sessionTokens.ts` - the refresh-token lifecycle: issue, rotate,
  revoke (one session or all of a user's sessions), list.
- `src/utils/cookies.ts` - the httpOnly refresh-token cookie.
- `src/utils/password.ts` - bcrypt password hashing (XMR ID accounts).
- `src/utils/otp.ts` - 6-digit email OTP generation/hashing and XMR ID
  generation.
- `src/utils/mailer.ts` - sends OTP emails over SMTP (logs to the console
  instead of sending if SMTP isn't configured -- see below).
- `src/utils/totp.ts` - TOTP secret generation, QR code, and code
  verification for 2FA.
- `src/utils/userView.ts` - the public-safe user JSON shape returned by the API.
- `src/configs/dbConfig.ts` - MongoDB connection setup.

Each app has its own `package.json`, `pnpm-lock.yaml`, and dependencies. There
is no root `package.json` or Render Blueprint file in this repository.

## Local setup and commands

Requirements: Node.js 20.19+ (or 22.12+) and pnpm. Run the frontend and backend
in separate PowerShell terminals.

1. Create `backend/.env` and `frontend/.env` using the variable lists below.
   Never commit these files or share their secret values.
2. Install and start the backend:

   ```powershell
   Set-Location backend
   pnpm install --frozen-lockfile
   pnpm dev
   ```

3. In a second terminal, install and start the frontend:

   ```powershell
   Set-Location frontend
   pnpm install --frozen-lockfile
   pnpm dev
   ```

Vite prints the local frontend URL (normally `http://localhost:5173`). Open
`/login` to test Google sign-in. MongoDB must be reachable and the Google OAuth
redirect URI must be registered before sign-in will work.

### Environment variables

`backend/.env`:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_SECRET` | Long random secret used to sign access tokens and 2FA pending tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `ACCESS_TOKEN_TTL` | Optional. How long an access token is valid, e.g. `15m`. Defaults to `15m`. Short on purpose -- see "Authentication model" below. |
| `REFRESH_TOKEN_TTL_DAYS` | Optional. How many days a "logged in device" session stays valid without being used. Defaults to `30`. |
| `GOOGLE_WEB_CLIENT_ID` | Google OAuth Web client ID. Also used as the Android ID-token audience. |
| `GOOGLE_WEB_CLIENT_SECRET` | Google OAuth Web client secret. Backend only; never put this in frontend config. |
| `GOOGLE_REDIRECT_URI` | Exact backend callback URL registered in Google Cloud; local example: `http://localhost:5000/api/auth/google/callback`. |
| `FRONTEND_URL` | Frontend origin to return to after authentication; local example: `http://localhost:5173`. |
| `ADMIN_EMAILS` | Comma-separated account emails (Google or XMR ID) that should have admin access. |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed to call the API; local example: `http://localhost:5173`. |
| `PORT` | Optional local backend port. Defaults to `5000`; if changed, update the local API URL and Google redirect URI too. |
| `TOTP_ISSUER` | Optional. The app name shown in the user's authenticator app next to their email. Defaults to `XMR Lab`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | SMTP credentials used to email OTP codes (XMR ID signup verification and password reset). **If these aren't set, OTP emails are only logged to the server console instead of being sent** -- fine for local development, but XMR ID signup/reset will not work for real users in production until these are set. Any SMTP provider works (e.g. a Gmail account with an App Password, SendGrid, Mailgun, Amazon SES). |

`frontend/.env`:

| Variable | Purpose |
| --- | --- |
| `VITE_BACKEND_URL` | Backend origin, local example: `http://localhost:5000`. |
| `VITE_BKASH_NUMBER` | Optional bKash Send Money number shown on the device registration page. |

The website does not need `VITE_GOOGLE_CLIENT_ID`; the OAuth client ID and
secret are used by the backend redirect flow. Vite variables are public and
embedded in the generated frontend, so never put secrets in `frontend/.env`.
The backend defaults to port `5000`; keep `PORT`, `VITE_BACKEND_URL`, and the
local `GOOGLE_REDIRECT_URI` consistent if you choose another port.

### Google Cloud Console: add the redirect URL

1. In Google Cloud Console, open **APIs & Services → Credentials** and create
   or select an **OAuth client ID** of type **Web application**.
2. Under **Authorized redirect URIs**, add the exact callback URL:
   - Local: `http://localhost:5000/api/auth/google/callback`
   - Render: `https://<your-backend-service>.onrender.com/api/auth/google/callback`
3. If your local backend uses another port or Render gives the backend another
   hostname, replace those examples with the actual values. The URI entered
   here must exactly equal `GOOGLE_REDIRECT_URI`, including protocol, host,
   path, and port. Add both local and production URLs if you use both.
4. Copy the client ID and client secret into the backend variables
   `GOOGLE_WEB_CLIENT_ID` and `GOOGLE_WEB_CLIENT_SECRET`. Keep the secret only
   on the backend.
5. In the OAuth consent screen settings, set the app name and support email.
   If the app is in Testing mode, add each test account under **Test users**.

The website flow starts at `GET /api/auth/google/start`; Google sends the
browser back to the backend callback. The backend verifies the code and
redirects to the frontend at `/auth/callback`. The Android app continues to
use `POST /api/auth/google` with its Google ID token; it is not changed by the
website redirect flow.

## Authentication model

Every login (Google or XMR ID) issues **two tokens**:

- An **access token** (a short-lived JWT, `ACCESS_TOKEN_TTL`, default 15
  minutes), sent as `Authorization: Bearer <access-token>` on every API
  request. The website keeps it only in memory (a JS variable) -- never in
  `localStorage`/`sessionStorage` -- so it isn't readable by, e.g., a
  malicious script that manages to run on the page (XSS) after the tab is
  closed, and it expires on its own quickly even if it does leak.
- A **refresh token** (a long random value, `REFRESH_TOKEN_TTL_DAYS`, default
  30 days), used only to get a new access token via `POST /api/auth/refresh`.
  For the website this is an `httpOnly; Secure; SameSite=None` cookie
  scoped to `/api/auth` -- JavaScript on the page can never read it at all.
  For the Android app (no cookie jar), the same refresh token is also
  returned as a `refreshToken` field in the JSON body; the app stores it in
  `EncryptedSharedPreferences` and sends it back as a body field instead of a
  cookie. The database stores a one-way hash of the active token. It also
  keeps the previous token's hash and an encrypted copy of the replacement
  for use during a 30-second grace window, allowing concurrent refresh
  requests to receive the same replacement token. Outside that window, a
  rotated token is invalid. The active token still rotates on refresh,
  limiting how long a stolen refresh token stays useful.

Each refresh token is tied to a **session** (`Session` model: user agent, IP,
created/last-used time). `GET /api/auth/sessions` is the "currently logged in
devices" list; `DELETE /api/auth/sessions/:id` signs out one of them;
`POST /api/auth/logout-all` signs out everywhere (including the current
device) by revoking every session.

If a user has **two-factor authentication (TOTP)** enabled, a successful
Google/XMR ID login does not get a session yet -- it gets
`{ "twoFactorRequired": true, "pendingToken": "..." }`. The client then calls
`POST /api/auth/2fa/verify-login` with that `pendingToken` plus the 6-digit
code from their authenticator app (or a backup code), which finally issues
the real access/refresh tokens. `pendingToken` expires after 5 minutes and is
useless for anything except finishing that one login.

**XMR ID** is the website/app's own email+password account type, for users
who don't want to use Google sign-in. It's independent of (but can coexist
with) a Google account on the same email -- signing up with Google first and
later setting an XMR ID password on that same account is not currently
supported; a Google sign-in for an email that already has an XMR ID account
simply links to it (no new account is created).

## API reference

All routes are mounted under `/api`. Routes marked **User** or **Admin**
require `Authorization: Bearer <access-token>`.

| Method | Endpoint | Access | What it does |
| --- | --- | --- | --- |
| `GET` | `/healthz` | Public | Health check: returns `{ "ok": true }`. |
| `GET` | `/api/auth/google/start` | Browser | Creates an OAuth state value and redirects the browser to Google. |
| `GET` | `/api/auth/google/callback` | Google redirect | Exchanges Google's authorization code, verifies the ID token, creates/finds the user, and returns to the frontend. |
| `POST` | `/api/auth/google` | Public | Google sign-in for clients without a browser redirect (Android app). Body: `{ "idToken" }`; returns a session or `{ "twoFactorRequired", "pendingToken" }`. |
| `POST` | `/api/auth/refresh` | Public (refresh token) | Body `{ "refreshToken" }` or the cookie; rotates and returns a new `{ "accessToken", "refreshToken", "user" }`. |
| `POST` | `/api/auth/logout` | Public (refresh token) | Revokes the current session's refresh token. |
| `POST` | `/api/auth/logout-all` | User | Revokes every session for the signed-in user. |
| `GET` | `/api/auth/sessions` | User | Lists the user's active sessions (user agent, IP, timestamps, which one is "current"). |
| `DELETE` | `/api/auth/sessions/:id` | User | Revokes one specific session. |
| `POST` | `/api/auth/xmrid/signup` | Public | Body: `{ "name", "email", "password", "phone"?, "recoveryPhone"?, "recoveryEmail"?, "homeAddress"?, "country"?, "billingAddress"? }`. Creates an unverified account, emails a 6-digit OTP, returns the new `xmrId`. |
| `POST` | `/api/auth/xmrid/verify-signup` | Public | Body: `{ "identifier", "code" }` (`identifier` is the XMR ID or email). Marks the account verified and logs it in. |
| `POST` | `/api/auth/xmrid/resend-otp` | Public | Body: `{ "identifier" }`. Re-sends the signup OTP if the account exists and isn't verified yet. |
| `POST` | `/api/auth/xmrid/login` | Public | Body: `{ "xmrId", "password" }` (`xmrId` also accepts the account's email). |
| `POST` | `/api/auth/forgot-password` | Public | Body: `{ "identifier" }`. Emails a password-reset OTP to the account's recovery email (or its email) if an XMR ID account exists. Always responds the same way either way, so it can't be used to check which accounts exist. |
| `POST` | `/api/auth/reset-password` | Public | Body: `{ "identifier", "code", "newPassword" }`. Also signs the account out everywhere. |
| `POST` | `/api/auth/2fa/setup` | User | Generates a new TOTP secret; returns `{ "secret", "otpAuthUrl", "qrDataUrl" }`. Does not enable 2FA yet. |
| `POST` | `/api/auth/2fa/enable` | User | Body: `{ "code" }`. Confirms the code from `2fa/setup`, turns 2FA on, and returns one-time `backupCodes`. |
| `POST` | `/api/auth/2fa/disable` | User | Body: `{ "code" }` (a TOTP code or a backup code). Turns 2FA off. |
| `POST` | `/api/auth/2fa/verify-login` | Public | Body: `{ "pendingToken", "code" }`. Finishes a login that returned `twoFactorRequired`. |
| `GET` | `/api/me` | User | Returns the signed-in user's profile. |
| `PUT` | `/api/me` | User | Updates any of `name`, `profilePic`, `address`, `billingAddress`, `country`, `phone`, `recoveryPhone`, `recoveryEmail`. |
| `GET` | `/api/devices` | User | Lists the signed-in user's registered devices, newest first. |
| `POST` | `/api/devices` | User | Registers a device. Body: `{ "deviceId", "model", "buildNumber", "bkashTransactionId" }`; new registrations are pending. |
| `GET` | `/api/admin/devices` | Admin | Lists devices, newest first. Optional filter: `?status=pending`, `approved`, or `rejected`. |
| `POST` | `/api/admin/devices/:id/approve` | Admin | Approves a registered device. |
| `POST` | `/api/admin/devices/:id/reject` | Admin | Rejects a device. Optional body: `{ "reason": "..." }`. |
| `POST` | `/api/activation/check` | User (Android app) | Checks `{ "deviceId", "model", "buildNumber" }`; authorization is decided by device ID and approval status. |

Device registration currently records a `400 BDT` activation fee and starts
with `pending` status. The admin checks the bKash transaction before approving
or rejecting a device. Device IDs are unique; the activation check matches the
device ID, not the model or build number.

## Build and type-check

Run frontend commands from `frontend/`:

```powershell
Set-Location frontend
pnpm run typecheck
pnpm run build
```

Run backend commands in another terminal, from the repository root:

```powershell
Set-Location backend
pnpm run typecheck
pnpm run build
```

The frontend build is written to `frontend/dist`. The backend build is written
to `backend/dist`; `pnpm start` runs that production build.

## Deploying on Render

There is currently no `render.yaml` in the repository, so create the two
services in the Render dashboard (or add a Blueprint file separately if you
want infrastructure-as-code).

### 1. Backend web service

- Create a **Web Service** from this repository and set **Root Directory** to
  `backend`. The backend lockfile is at `backend/pnpm-lock.yaml`; if the root
  directory is left blank, the build runs in the repository root and cannot
  find that lockfile.
- **Build Command:** `pnpm install --frozen-lockfile && pnpm build`
- **Start Command:** `pnpm start`
- Add the backend variables from the table above in Render's environment
  settings. Use a managed/external MongoDB URI and a strong generated
  `JWT_SECRET`; do not commit either.
- Set `GOOGLE_REDIRECT_URI` to
  `https://<your-backend-service>.onrender.com/api/auth/google/callback`.
- Set `FRONTEND_URL` to the frontend's public origin, for example
  `https://<your-frontend-site>.onrender.com`.
- Set `CORS_ORIGINS` to that same frontend origin (no path).
- Render supplies `PORT`; do not hardcode a production port.

### 2. Frontend static site

- Create a **Static Site** from the same repository and set **Root Directory**
  to `frontend`.
- **Build Command:** `pnpm install --frozen-lockfile && pnpm build`
- **Publish Directory:** `dist`
- Set `VITE_BACKEND_URL` to the backend origin,
  `https://<your-backend-service>.onrender.com`.
- Set `VITE_BKASH_NUMBER` if you want to show a real payment number.
- Add a rewrite rule for React Router deep links: source `/*`, destination
  `/index.html`, action **Rewrite**. This is needed for URLs such as `/login`,
  `/account`, and `/auth/callback` to load on refresh.

### 3. Finish Google setup and redeploy

Add the production callback URL to the Web OAuth client's **Authorized
redirect URIs** in Google Cloud. Confirm `GOOGLE_WEB_CLIENT_ID` and
`GOOGLE_WEB_CLIENT_SECRET` are set on the backend, then redeploy both services.
If either Render service gets a new hostname, update all related values:

- Backend `GOOGLE_REDIRECT_URI` and Google Cloud's authorized redirect URI.
- Backend `FRONTEND_URL` and `CORS_ORIGINS`.
- Frontend `VITE_BACKEND_URL` (then rebuild the static site).

After deployment, check `https://<your-backend-service>.onrender.com/healthz`
for `{ "ok": true }`, then test sign-in and the account/device pages on the
public website.

## Common maintenance changes

- **Add/change an API:** edit its route under `backend/src/routes/`, mount it
  in `backend/src/server.ts` if it is a new router, then update the matching
  request helper in `frontend/src/lib/api.ts` and the page that uses it.
- **Change user/device data:** update `backend/src/models/`, and check all
  route and frontend code using the fields.
- **Add an admin:** add the Google account email to backend `ADMIN_EMAILS`.
  Removing an email from that variable does not demote an existing admin;
  also set that user's `isAdmin` field to `false` in MongoDB when revoking
  access.
- **Change the activation fee:** update `ACTIVATION_FEE_BDT` in
  `backend/src/routes/devices.ts` and the matching default in
  `backend/src/models/Device.ts`; update the displayed amount in
  `frontend/src/pages/Devices.tsx` as well.
- **Change the public payment number:** update `VITE_BKASH_NUMBER` on the
  frontend deployment and rebuild/redeploy the static site.
- **Change a page or its design:** edit the related file under
  `frontend/src/pages/` and its CSS in `frontend/src/`.
- **Change service domains:** follow the Render checklist above and update
  Google Cloud's redirect URI too.
- **Add phone/SMS OTP delivery:** not implemented yet. `recoveryPhone` is
  stored on the user profile for the future, but `forgot-password` and
  signup verification only ever email the code today -- there's no SMS
  gateway wired in. To add one, send the code from `issueOtp()`/
  `forgotPassword()` in `backend/src/routes/xmrid.ts` through that
  provider's API instead of (or in addition to) `sendOtpEmail`.
