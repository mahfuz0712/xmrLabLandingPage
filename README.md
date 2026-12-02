
# XMR Lab Website

A MUX-inspired landing page and documentation site for XMR Lab, built with Vite, React, TypeScript, and Tailwind CSS v4.

## Requirements

- Node.js 20.19+ or 22.12+
- pnpm

## Accounts, devices and activation

Alongside the marketing site, this repo now also has:

- **Sign in with Google**, **My Account**, **My Devices** pages (`src/pages/`)
  for registering the device(s) a user will run XMR Lab on and paying the
  one-time activation fee via bKash.
- An **Admin dashboard** (`/admin`) for manually verifying a bKash
  transaction and approving a device.
- A **backend/** API (Express + MongoDB) that both this site and the XMR Lab
  Android app talk to. See [`backend/README.md`](backend/README.md) for how
  it works, how to set it up locally, and the full Google OAuth setup guide
  (you need this before any of the account pages will work).

To run the frontend against it locally:

```bash
cp .env.example .env.local   # fill in VITE_GOOGLE_CLIENT_ID + VITE_API_BASE_URL
cd backend && cp .env.example .env && npm install && npm run dev   # in one terminal
pnpm install && pnpm run dev                                       # in another
```

## Run locally

```bash
pnpm install
pnpm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
pnpm run build
pnpm run preview
```

The production site is generated in `dist/`.

Run the TypeScript check with:

```bash
pnpm run typecheck
```

## Deploy with Render

Create a Render Blueprint from this repository. Render uses `render.yaml` to
build the Vite site and route client-side paths to `index.html`, and to
deploy `backend/` as a second, Node-runtime service (`xmr-lab-backend`). Set
`VITE_GOOGLE_CLIENT_ID` and `VITE_API_BASE_URL` as build-time env vars on the
static site's Render service, and the backend's own env vars (see
`backend/.env.example`) as secrets on the `xmr-lab-backend` service.

## Customize

- Update the GitHub repository and release URLs in `src/App.tsx`.
- Replace the illustrative screenshot mockups in `ScreenshotMock` with real app screenshots when available.
- Update documentation content in the `Docs` component to match the exact behavior of the current XMR Lab release.

## Automatic APK Download

The website checks the GitHub Releases API:

`https://api.github.com/repos/mahfuz0712/XMR-Lab/releases?per_page=100`

It follows these rules:

1. Only numeric semantic version tags are accepted, such as `1.0.0`, `1.0.1`, or `2.0.0`.
2. Tags with a `v` prefix, such as `v1.0.0`, are ignored.
3. Non-version tags such as `latest` are ignored.
4. Draft releases and prereleases are ignored.
5. Releases without an APK asset are ignored.
6. Versions are compared numerically, so `1.10.0` is newer than `1.9.0`.
7. The highest matching version containing an APK is selected.
8. The download button links directly to that APK asset.

If the GitHub API is unavailable or no matching APK is found, the download button falls back to the GitHub Releases page.

## Notes

Documentation is intentionally conservative: device and USB compatibility can vary by build and hardware.
