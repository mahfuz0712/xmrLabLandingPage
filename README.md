
# XMR Lab Website + Activation Backend

The XMR Lab website, account system, and the activation API the Android app
checks against. Two pieces, deployed together from this one repo:

- **[`frontend/`](frontend)** — the Vite/React/Tailwind landing page and
  docs, plus Sign in with Google, My Account, My Devices (register a
  device + pay the one-time 400 BDT bKash activation fee), and an Admin
  dashboard to manually approve a device against its bKash transaction.
- **[`backend/`](backend)** — the Express + MongoDB API behind all of
  that, shared with the XMR Lab Android app (which calls
  `POST /api/activation/check` before unlocking its install flow). Start
  here: [`backend/README.md`](backend/README.md) has the full Google OAuth
  setup walkthrough and API reference.

## Run locally

```bash
cd backend && cp .env.example .env   # fill in, see backend/README.md
pnpm install && pnpm run dev           # in one terminal

cd frontend && cp .env.example .env.local
pnpm install && pnpm run dev         # in another terminal
```

## Deploy with Render (one Blueprint, both services)

`render.yaml` at the repo root deploys **both** `frontend/` (as a static
site) and `backend/` (as a Node web service) from a single Render
Blueprint:

1. Render dashboard → **New** → **Blueprint** → pick this repo.
2. Render reads `render.yaml` and asks you, once, for each value marked
   `sync: false` in it: `MONGODB_URI` (your MongoDB Atlas connection
   string), `GOOGLE_WEB_CLIENT_ID` and `GOOGLE_WEB_CLIENT_SECRET` (the
   Google Cloud OAuth Web client credentials), `GOOGLE_REDIRECT_URI` (the
   backend callback URL registered in Google Cloud), `FRONTEND_URL` (the
   website origin), and `ADMIN_EMAILS` (your own Gmail). See
   `backend/README.md` for Google OAuth setup. `JWT_SECRET` is generated
   for you.
3. Deploy. Nothing else to configure by hand afterward.

If you ever rename either service in `render.yaml`, update the two
hardcoded cross-service URLs in it (`CORS_ORIGINS` and
`VITE_API_BASE_URL`) to match — Render Blueprints can't build a
`https://<service-name>.onrender.com` string for you automatically.

## Notes

Documentation on the site is intentionally conservative: device and USB
compatibility can vary by build and hardware.
