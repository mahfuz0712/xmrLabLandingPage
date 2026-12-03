# XMR Lab Website and Activation API

This repository contains the XMR Lab landing page, account/device portal, and
the API used by the website and Android app. This root README is the project
maintenance guide; there are no separate frontend or backend READMEs.

## Project layout

### Frontend (`frontend/`)

- `src/App.tsx` - page routes, site header/footer, landing page, and documentation.
- `src/pages/Login.tsx` and `src/components/GoogleSignInButton.tsx` - manual
  Google sign-in button that starts the backend redirect flow.
- `src/pages/GoogleAuthCallback.tsx` - receives the backend session token after
  Google redirects back, saves it, then loads the signed-in user.
- `src/lib/auth.tsx` - shared authentication state, session restore, sign-out,
  and profile refresh.
- `src/lib/api.ts` - API base URL, session token storage, request helpers, and
  frontend API functions.
- `src/pages/Account.tsx`, `Devices.tsx`, and `Admin.tsx` - account/profile,
  device registration, and admin approval screens.
- `src/components/RequireAuth.tsx` - protects signed-in and admin-only pages.
- `src/styles.css` and `src/account.css` - global/site and account-page styles.
- `index.html` - page metadata and frontend entry point.

### Backend (`backend/`)

- `src/index.ts` - loads environment variables, connects to MongoDB, and starts
  the HTTP server.
- `src/server.ts` - configures JSON parsing and CORS, mounts API routes, and
  exposes `/healthz`.
- `src/routes/` - HTTP endpoint behavior (see the API table below).
- `src/middlewares/auth.ts` - checks session JWTs and admin permissions.
- `src/models/User.ts` and `Device.ts` - MongoDB data models.
- `src/utils/googleAuth.ts` - verifies Google's ID tokens.
- `src/utils/jwt.ts` - creates and verifies the site's session JWTs.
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
| `JWT_SECRET` | Long random secret used to sign application sessions. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `GOOGLE_WEB_CLIENT_ID` | Google OAuth Web client ID. Also used as the Android ID-token audience. |
| `GOOGLE_WEB_CLIENT_SECRET` | Google OAuth Web client secret. Backend only; never put this in frontend config. |
| `GOOGLE_REDIRECT_URI` | Exact backend callback URL registered in Google Cloud; local example: `http://localhost:5000/api/auth/google/callback`. |
| `FRONTEND_URL` | Frontend origin to return to after authentication; local example: `http://localhost:5173`. |
| `ADMIN_EMAILS` | Comma-separated Google account emails that should have admin access. |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed to call the API; local example: `http://localhost:5173`. |
| `PORT` | Optional local backend port. Defaults to `5000`; if changed, update the local API URL and Google redirect URI too. |

`frontend/.env`:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend origin, local example: `http://localhost:5000`. |
| `VITE_BKASH_NUMBER` | Optional bKash Send Money number shown on the device registration page. |

The website does not need `VITE_GOOGLE_CLIENT_ID`; the OAuth client ID and
secret are used by the backend redirect flow. Vite variables are public and
embedded in the generated frontend, so never put secrets in `frontend/.env`.
The backend defaults to port `5000`; keep `PORT`, `VITE_API_BASE_URL`, and the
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

## API reference

All routes are mounted under `/api`. Routes marked **User** or **Admin**
require `Authorization: Bearer <session-token>`. The Android app must send a
valid session token after Google sign-in.

| Method | Endpoint | Access | What it does |
| --- | --- | --- | --- |
| `GET` | `/healthz` | Public | Health check: returns `{ "ok": true }`. |
| `GET` | `/api/auth/google/start` | Browser | Creates an OAuth state value and redirects the browser to Google. |
| `GET` | `/api/auth/google/callback` | Google redirect | Exchanges Google's authorization code, verifies the ID token, creates/finds the user, and returns to the frontend. |
| `POST` | `/api/auth/google` | Public | Android sign-in. Body: `{ "idToken": "..." }`; returns `{ "token", "user" }`. |
| `GET` | `/api/me` | User | Returns the signed-in user's profile. |
| `PUT` | `/api/me` | User | Updates any of `name`, `profilePic`, `address`, `country`. |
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
  `backend`.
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
- Set `VITE_API_BASE_URL` to the backend origin,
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
- Frontend `VITE_API_BASE_URL` (then rebuild the static site).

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
