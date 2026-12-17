# Deployment

Updated 2026-12-17.

## 1. Current state

No hosting account is connected in this repository, and no deployment has been made. The only host-specific artefact in the workspace is `.freebuff/project-id`, which belongs to the Freebuff Sites workspace and is git-ignored.

The intended runtime from [ARCHITECTURE.md](ARCHITECTURE.md) is a Cloudflare Worker style runtime (Freebuff Sites). `server/worker.mjs` implements that runtime style without dependencies. Because no host is configured, no hosting behaviour was verified on a real host; only file contents and local module-level checks were done.

## 2. Configuration files and which target they apply to

| File | Applies to | Purpose | Verification status |
| --- | --- | --- | --- |
| `server/worker.mjs` | Freebuff Sites / Cloudflare Worker style runtime (intended target) | Serves built assets, SPA fallback, JSON API routes, health, server-side secrets | Module invoked locally with fake `ASSETS`; not run on a real host |
| `public/_redirects` (built to `dist/_redirects`) | Static hosting on Netlify or Cloudflare Pages | `/api/*` → `/api-404.json` 404; every other path → `/index.html` 200 | File present in `dist/`; not deployed |
| `netlify.toml` | Netlify (optional alternative) | Build command, publish directory, the same redirects and security headers | Not deployed |
| `vercel.json` | Vercel (optional alternative) | Filesystem first, `/api/*` → `/api-404.json` 404, other paths → `/index.html`, security headers | Not deployed |
| `public/api-404.json` | Static hosts | JSON body for unknown API paths | Served from `dist/`; not deployed |

If the project is deployed to Freebuff Sites, `server/worker.mjs` is the configuration that applies. If it is deployed as a static build to Netlify or Cloudflare Pages, `public/_redirects` (in `dist/`) applies; `netlify.toml` adds headers on Netlify. `vercel.json` applies only to Vercel. The three static-host files are alternatives, not a combined setup. Static hosts do not run `/api/health`, `/api/countries`, `/api/air`, `/api/intelligence` or `/api/briefing`; those routes need the worker or a separate API. Unknown `/api/*` paths return JSON 404 on every listed configuration.

## 3. Build

```bash
npm install
npm run build
```

Output is `dist/`: `index.html`, `assets/`, `logo.svg`, `demo-apod.svg`, `api-404.json` and `_redirects`. No secrets are compiled into the bundle: only `VITE_*` public settings are present. The worker file is deployed separately as the runtime entry point; `dist/` contains only static assets.

Vite preview (`npm run preview`) is a local static preview and does not apply the hosting redirect rules. Do not use it to claim hosting fallback works.

## 4. Worker routes (`server/worker.mjs`)

- `GET /api/health` — 200 JSON with per-provider configuration status; never returns secret values.
- `GET /api/countries` — needs `RESTCOUNTRIES_API_KEY`; returns 503 `NOT_CONFIGURED` without it, 405 for other methods.
- `GET /api/air?lat=&lon=&radius=` — validates coordinates (400 on bad input), needs `OPENAQ_API_KEY`; 503 without it.
- `POST /api/intelligence` and `POST /api/briefing` — need `INTELLIGENCE_API_URL`, `INTELLIGENCE_API_KEY` and `INTELLIGENCE_MODEL`; return 503 `NOT_CONFIGURED` otherwise. The server collects public facts (GDELT, USGS, Frankfurter, NASA APOD), asks an OpenAI-compatible model for JSON, validates the shape and drops unknown source ids. No model was called during the audit.
- Unknown `/api/*` — JSON 404 `{"error":"NOT_FOUND",...}`.
- Other GET paths — static asset if present; otherwise `index.html` for app routes; a missing path with a file extension returns 404. Requests without an `ASSETS` binding return JSON 500 `NOT_CONFIGURED`.

## 5. Environment and secrets

Public browser variables are listed in [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md): `VITE_TILE_URL`, `VITE_TILE_ATTRIBUTION`, `VITE_INTELLIGENCE_ENDPOINT`.

Server-only variables belong in the host's secret store: `RESTCOUNTRIES_API_KEY`, `OPENAQ_API_KEY`, `INTELLIGENCE_API_URL`, `INTELLIGENCE_API_KEY`, `INTELLIGENCE_MODEL` (plus optional `RESTCOUNTRIES_BASE_URL`, `OPENAQ_BASE_URL`). Never prefix them with `VITE_`.

For live AtlasPulse Intelligence on a static host with the worker, set the build-time `VITE_INTELLIGENCE_ENDPOINT` to the worker URL ending in `/api/intelligence` (for example `https://your-worker.example.workers.dev/api/intelligence`) so the browser can reach the server route.

## 6. Checks to run after a real deploy

- `GET /` and a direct request to `/dashboard` and `/settings` return 200 `index.html` (not a host 404).
- A static asset returns 200; a missing file returns 404.
- `GET /api/health` returns 200 and reports providers as configured/not configured.
- `GET /api/does-not-exist` returns 404 with `content-type: application/json` and an error body.
- `POST` to `/api/intelligence` without server model secrets returns 503 `NOT_CONFIGURED` and the browser shows Demo Mode.
- Security headers from the platform config are present on document, asset and API responses.
- No secret string appears in `dist/` or a response body.
- Console is clean on every route.

## 7. Rollback

- Keep the built artefact and previous commit available; redeploy the previous build if needed.
- The worker has no database migrations and no persistent storage, so rollback is a file/deploy replacement only.

## 8. Domain and name

Earlier checks on 2026-12-13 found `atlaspulse.app` registered by a third party and `atlaspulse.com` registered and used by an investment research business. No domain is included in this repository and no DNS is configured. Treat the name as uncleared for trademark use; get legal advice before branding or buying a domain.
