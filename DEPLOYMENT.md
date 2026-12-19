# Deployment

Updated 2026-12-17.

## 1. Current state

The repository is a public portfolio showcase. It does not publish access links to the hosted application. The only host-specific artefact in the workspace is `.freebuff/project-id`, which belongs to the Freebuff Sites workspace and is git-ignored.

The existing Vercel deployment is private. On 2026-12-17 its production URL was checked with `curl` for `/`, `/dashboard` and `/settings`. Every path returned `302` to the Vercel sign-in flow, so an unauthenticated visitor cannot load the app. Vercel Authentication applies to all deployment URLs, including production. This repository intentionally contains no deployment URL or preview link.

## 2. Vercel deployment access

The repository `main` branch is connected to the Vercel project. Vercel Authentication must stay enabled for **All Deployments**, so preview and production deployment URLs all require an authorised Vercel sign-in. Do not switch production to public access and do not add deployment links to the README, docs or repository metadata.

Check access without signing in: a request to the production deployment must return `302` to the Vercel sign-in flow, not AtlasPulse HTML. Test at least `/`, `/dashboard` and `/settings`.

On the next `main` commit/push (or a Vercel redeploy), Vercel rebuilds with `vercel.json` as committed in `c249592`. That config:

- serves existing files first (`{ "handle": "filesystem" }`);
- returns JSON 404 for unknown `/api/*` paths via `/api-404.json`;
- falls back to `/index.html` for app routes;
- adds `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy` headers.

Static Vercel hosting has no server routes: `/api/health`, `/api/countries`, `/api/air`, `/api/intelligence` and `/api/briefing` return the JSON 404 fallback unless the Node worker or Python service is deployed separately and reachable.

## 3. Configuration files and targets

| File | Applies to | Purpose | Verification status |
| --- | --- | --- | --- |
| `server/worker.mjs` | Freebuff Sites / Cloudflare Worker style runtime (optional) | Serves built assets, SPA fallback, JSON API routes, health, countries/air secrets, proxy to Python intelligence | Checked locally with `node --test server/worker.test.mjs` and a real Python service; not run on a real host |
| `public/_redirects` (built to `dist/_redirects`) | Static hosting on Netlify or Cloudflare Pages | `/api/*` → `/api-404.json` 404; every other path → `/index.html` 200 | File present in `dist/`; not deployed |
| `netlify.toml` | Netlify (optional alternative) | Build command, publish directory, the same redirects and security headers | Not deployed |
| `vercel.json` | Vercel (the existing private deployment target) | Filesystem first, `/api/*` → `/api-404.json` 404, other paths → `/index.html`, security headers | Committed in `c249592` on `main`; deployment content not inspected because production is protected |
| `public/api-404.json` | Static hosts | JSON body for unknown API paths | Served from `dist/`; not deployed |
| `services/intelligence/` | Python host (optional backend for live AI) | Grounded answers, Daily Briefing, `/health`, `/api/intelligence`, `/api/briefing` | Runs and is tested locally; not deployed |

If the project is deployed to Freebuff Sites, `server/worker.mjs` applies. On Vercel, `vercel.json` applies. On Netlify or Cloudflare Pages static hosting, `public/_redirects` applies; `netlify.toml` adds headers on Netlify. The static-host files are alternatives, not a combined setup. Unknown `/api/*` paths return JSON 404 on every listed configuration.

## 4. Build

```bash
npm install
npm run build
```

Output is `dist/`: `index.html`, `assets/`, `logo.svg`, `demo-apod.svg`, `api-404.json` and `_redirects`. No secrets are compiled into the bundle: only `VITE_*` public settings are present. The worker file is deployed separately as the runtime entry point; `services/intelligence/` is deployed separately as a Python process; `dist/` contains only static assets.

Vite preview (`npm run preview`) is a local static preview and does not apply the hosting redirect rules. Do not use it to claim hosting fallback works.

## 5. Deploying the Python intelligence service

The Python service has no third-party dependencies. On any host with Python 3.10+:

```bash
# set server-only variables on the host (or in a secret store):
# INTELLIGENCE_API_URL, INTELLIGENCE_API_KEY, INTELLIGENCE_MODEL
# INTELLIGENCE_HOST=0.0.0.0, INTELLIGENCE_PORT=<port>
# ALLOWED_ORIGINS=https://your-frontend-origin
python -m services.intelligence
```

Then choose one connection path:

- **Direct:** set build-time `VITE_INTELLIGENCE_ENDPOINT=https://your-python-host/api/intelligence` and add the frontend origin to `ALLOWED_ORIGINS`.
- **Worker proxy:** set `INTELLIGENCE_SERVICE_URL=https://your-python-host` on `server/worker.mjs`, and set `VITE_INTELLIGENCE_ENDPOINT=/api/intelligence` for the browser.

No Python host is configured in this repository, and the live model path was not tested with real credentials. Without the model variables the service reports `model.configured: false` and answers `503 NOT_CONFIGURED`.

## 6. Worker routes (`server/worker.mjs`)

- `GET /api/health` — 200 JSON with per-provider configuration status; never returns secret values.
- `GET /api/countries` — needs `RESTCOUNTRIES_API_KEY`; 503 `NOT_CONFIGURED` without it, 405 for other methods.
- `GET /api/air?lat=&lon=&radius=` — validates coordinates (400 on bad input), needs `OPENAQ_API_KEY`; 503 without it.
- `POST /api/intelligence` and `POST /api/briefing` — proxy to the Python service at `INTELLIGENCE_SERVICE_URL`; 503 `NOT_CONFIGURED` when the URL is missing, 502 when Python is unreachable or returns invalid JSON, 413 for an oversized body. Status and JSON body from Python are preserved.
- Unknown `/api/*` — JSON 404 `{"error":"NOT_FOUND",...}`.
- Other GET paths — static asset if present; otherwise `index.html` for app routes; a missing path with a file extension returns 404. Requests without an `ASSETS` binding return JSON 500 `NOT_CONFIGURED`.

## 7. Checks to run after a real deploy

- `GET /` and direct requests to `/dashboard` and `/settings` return 200 `index.html` (not a host 404).
- A static asset returns 200; a missing file returns 404.
- `GET /api/does-not-exist` returns 404 with `content-type: application/json` and an error body.
- `GET /api/health` returns 200 (worker) or 404 JSON (static-only host).
- `POST /api/intelligence` without model secrets returns 503 `NOT_CONFIGURED` (Python/worker) or JSON 404 (static-only host); the browser shows Demo Mode or a clear error.
- Security headers from the platform config are present on document, asset and API responses.
- No secret string appears in `dist/` or a response body.
- In an unauthenticated private browser window, the production URL redirects to the Vercel sign-in flow.
- Console is clean on every route.

## 8. Rollback

- Keep the built artefact and previous commit available; redeploy the previous build if needed.
- The worker and Python service have no database migrations and no persistent storage, so rollback is a file/deploy replacement only.

## 9. Domain and name

Earlier checks on 2026-12-13 found `atlaspulse.app` registered by a third party and `atlaspulse.com` registered and used by an investment research business. The existing Vercel deployment uses a Vercel-provided hostname. No custom domain is included in this repository and no DNS is configured. Treat the name as uncleared for trademark use; get legal advice before branding or buying a domain.
