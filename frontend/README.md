
# XMR Lab Website

A MUX-inspired landing page and documentation site for XMR Lab, built with Vite, React, TypeScript, and Tailwind CSS v4. It also has the account/activation pages described in the [root README](../README.md): Sign in with Google, My Account, My Devices, and an Admin dashboard, talking to the [`backend/`](../backend) API.

## Requirements

- Node.js 20.19+ or 22.12+
- pnpm

## Run locally

Start the backend first (see [`../backend/README.md`](../backend/README.md)), then:

```bash
cp .env.example .env.local   # fill in VITE_GOOGLE_CLIENT_ID + VITE_API_BASE_URL
pnpm install
pnpm run dev
```

Open the local URL printed by Vite. The account pages (`/login`, `/account`,
`/devices`, `/admin`) won't work until the backend is running and
`.env.local` points at it.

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

## Deploying

See the [root README](../README.md) for the Render Blueprint, which deploys
this folder and `backend/` together from one `render.yaml`.

## Customize

- Update the GitHub repository and release URLs in `src/App.tsx`.
- Replace the illustrative screenshot mockups in `ScreenshotMock` with real app screenshots when available.
- Update documentation content in the `Docs` component to match the exact behavior of the current XMR Lab release.
- `src/pages/Devices.tsx` has a `BKASH_NUMBER` placeholder — set it to your real bKash "Send Money" number before going live.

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
