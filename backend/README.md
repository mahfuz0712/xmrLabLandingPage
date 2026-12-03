# XMR Lab activation backend

A small Express + MongoDB API behind the landing page's **My Account** / **My
Devices** / **Admin** pages, and behind the XMR Lab Android app's activation
check. See the root [README](../README.md) for what the whole project does;
this folder is just the API.

## What it does

- Google Sign-In (shared by the website and the Android app) creates/finds a
  `User`.
- A signed-in user can register a `Device` (model, build number, and a
  **Device ID** -- see "Why Device ID and not IMEI/Serial" below) along with
  a bKash transaction ID, which starts out `pending`.
- An admin (any Google account listed in `ADMIN_EMAILS`) reviews pending
  devices against the actual bKash transaction and approves or rejects them.
- The Android app calls `POST /api/activation/check` with its own Device ID
  right after Google Sign-In; it only proceeds past the activation screen if
  that ID is registered to the signed-in account **and** approved.

## Why "Device ID" and not IMEI or hardware Serial Number

Two real constraints ruled those out:

1. Most XMR Lab installs are on **WiFi-only tablets**, which have no
   cellular modem at all -- there is no IMEI to read, full stop.
2. Starting with Android 10, a normal (non-system, non-privileged) app
   cannot read the hardware serial number either -- `Build.getSerial()`
   throws `SecurityException` without `READ_PRIVILEGED_PHONE_STATE`, which
   third-party apps can't hold.

So "Device ID" here is `Settings.Secure.ANDROID_ID`: unique per
app-signing-key + device + user, readable with zero special permission on
every Android version this app supports, and stable across reinstalls (it
only changes on a factory reset). `model` and `buildNumber` are stored too,
but purely for the admin's and the user's own reference -- they are **not**
part of the activation match, because a device's build number legitimately
changes after a system/OTA update and would otherwise lock out an
already-approved device.

## Local setup

The backend is written in TypeScript; internal imports use the `@/` alias
for `src/`. For a production build, run `pnpm run build` and then `pnpm start`.

```bash
cd backend
cp .env.example .env   # fill in the values, see below
pnpm install
pnpm run dev
```

The API listens on `http://localhost:4000` (`PORT` in `.env`). `GET
/healthz` should return `{"ok":true}` once MongoDB connects.

### 1. MongoDB

Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/cloud/atlas),
create a database user, allow network access from anywhere (0.0.0.0/0, or
Render's IPs once deployed), and copy the connection string into
`MONGODB_URI`.

### 2. Google OAuth (Web client)

Both the website and the Android app use Google Sign-In, but **this backend
uses one Web application client ID**. The website uses Google's OAuth
authorization-code redirect flow; the Android app requests an ID token
whose audience is this same Web client ID.

Step by step in the [Google Cloud Console](https://console.cloud.google.com/):

1. Create a project (or reuse an existing one) -- top-left project picker →
   **New Project** → name it e.g. "XMR Lab".
2. **APIs & Services → OAuth consent screen**:
   - User type: **External**.
   - App name: "XMR Lab", pick a support email, add your email as a test
     user if the app stays in "Testing" mode (fine for now -- you don't need
     to submit it for Google verification unless you want to remove the
     "unverified app" warning for strangers).
   - Scopes: the default `email`, `profile`, `openid` are enough, don't add
     more.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - **Type: Web application.** Name it e.g. "XMR Lab". Under
     **Authorized redirect URIs**, add the backend callback URL:
     - Local development: `http://localhost:4000/api/auth/google/callback`
     - Production: `https://<your-backend-host>/api/auth/google/callback`

     Replace `<your-backend-host>` with the deployed backend hostname, with
     no trailing slash. The production URL must exactly match
     `GOOGLE_REDIRECT_URI` in the backend environment. Click Create, then
     copy the **Client ID** and **Client secret**. Set them in the backend
     environment as `GOOGLE_WEB_CLIENT_ID` and `GOOGLE_WEB_CLIENT_SECRET`.
     Keep the client secret on the backend only. Use the same Client ID for
     the Android app's `web_client_id` string resource (see `BUILDING.md` in
     the `xmr-lab` repo). The website no longer needs `VITE_GOOGLE_CLIENT_ID`.
   - **Type: Android.** Name it e.g. "XMR Lab app". Package name:
     `com.xmrlab.android`. SHA-1 certificate fingerprint: get it with
     ```bash
     keytool -list -v -keystore your-release-key.jks -alias your-alias
     # or, for a debug build:
     ./gradlew signingReport
     ```
     Click Create. **You don't need this client ID's value anywhere** --
     just having it registered (package name + SHA-1 on file with Google)
     is what lets Google Sign-In work from the APK. Register the SHA-1 for
     every keystore you'll actually ship with (debug, and your real release
     keystore) as separate Android client entries under the same project.

### 3. The rest of `.env`

- `GOOGLE_REDIRECT_URI`: the exact callback URI registered above, such as
  `http://localhost:4000/api/auth/google/callback` locally.
- `FRONTEND_URL`: the website origin to return to after authentication, such
  as `http://localhost:5173` locally or the deployed website origin.
- `JWT_SECRET`: any long random string (`node -e
  "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
- `ADMIN_EMAILS`: your own Google account email(s), comma-separated. The
  first time you sign in with one of these, your account is marked admin.
- `CORS_ORIGINS`: the landing page's URL(s) that are allowed to call this
  API from a browser (`http://localhost:5173` for local dev, plus the
  deployed Render URL). The Android app isn't a browser and isn't affected
  by this list.

## Deploying

See the [root README](../README.md) — `render.yaml` there deploys this
folder and `frontend/` together as one Render Blueprint, and prompts you
for `MONGODB_URI`, `GOOGLE_WEB_CLIENT_ID` and `ADMIN_EMAILS` during setup
(they're deliberately not committed). `JWT_SECRET` is generated for you.

The website redirects to `GET /api/auth/google/start`; Google returns to
`GET /api/auth/google/callback`. The callback redirects back to the frontend
at `/auth/callback`. The existing `POST /api/auth/google` endpoint remains
available for the Android app, which submits `{ idToken }`.

## API

All endpoints are under `/api`. Authenticated ones expect `Authorization:
Bearer <token>`, where `<token>` is the JWT returned by `POST
/api/auth/google`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/google` | - | Body `{ idToken }`. Verifies the Google ID token, creates/finds the user, returns `{ token, user }`. |
| GET | `/api/me` | user | Current profile. |
| PUT | `/api/me` | user | Body any of `{ name, profilePic, address, country }`. |
| GET | `/api/devices` | user | This user's own devices. |
| POST | `/api/devices` | user | Body `{ deviceId, model, buildNumber, bkashTransactionId }`. Creates a `pending` device. |
| GET | `/api/admin/devices` | admin | All devices (optionally `?status=pending`), with owner email/name populated. |
| POST | `/api/admin/devices/:id/approve` | admin | Marks a device `approved`. |
| POST | `/api/admin/devices/:id/reject` | admin | Body `{ reason }` (optional). Marks a device `rejected`. |
| POST | `/api/activation/check` | user (app) | Body `{ deviceId, model, buildNumber }`. Returns `{ authorized, reason }`, `reason` one of `approved` / `pending` / `rejected` / `not_registered`. |
