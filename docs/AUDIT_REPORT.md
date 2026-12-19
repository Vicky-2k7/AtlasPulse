# AtlasPulse Audit Report

Date: 2026-12-17
Branch: `main` at `c249592` (earlier audit work is committed on `origin/main`; the Python service, worker proxy and doc updates from sections 8–9 are uncommitted). Baseline: `bbba401`.
Scope: functional audit and stability fixes without a new visual redesign, then a multi-language backend addition and public deployment-link audit.

## 1. Summary

The approved NASA-style visual design is unchanged. The audit confirmed and fixed functional defects,
added a labelled offline Demo Mode and AtlasPulse Intelligence (demo engine plus optional server
boundary), added hosting fallback files and an optional server runtime, and updated documentation and
screenshots.

No commit, push or deployment was made. No API keys were requested, added or exposed.

## 2. Detected issues and fixes

| # | Issue | Evidence | Fix |
| --- | --- | --- | --- |
| 1 | NASA APOD `url` is the article page, not the image | WordPress `apod-basic` feed for 261216 has `url` = article page and `hdurl` = image; video entries have `<video><source src>` in `basic_html` | Provider resolves image (`hdurl` → image `url` → `og:image`), video source and embed; `ApodMedia` renders image, video, embed or a labelled fallback to the official entry |
| 2 | Globe did not focus the selected place or earthquake; label misplaced; Sydney polygon wrong | Interaction audit and geometry review | Globe flies to selection, label sits beside marker, Australia/Sydney land polygon corrected, projection extracted to `projection.ts` and unit tested |
| 3 | Command palette Enter before debounce did nothing | Rapid typing + Enter before 180 ms debounce | Enter falls back to the top local match for the current query |
| 4 | Recent search history was lost on palette close | State updater side effect lost on unmount | `useRecentSearches.remember` persists synchronously from current state; verified in browser suite |
| 5 | Assistant page overflowed at 375 px | Overflow probe | `grid-cols-1` + `min-w-0` on layout; overflow sweep passes at 375/768/1024/1440 px |
| 6 | Duplicate saved locations could be added | Dialog review | Duplicate name/coordinate check with a clear "already exists" message |
| 7 | Air-quality demo timestamps parsed incorrectly; weather had no local time | Demo view review | Timestamps created with `new Date(...)`; weather shows local time from the returned timezone |
| 8 | Countries, air quality and AI were dead ends without credentials | Product audit | Live mode shows setup explanations (no dead controls); Demo Mode provides labelled sample content; AtlasPulse Intelligence has a working demo engine |
| 9 | No offline mode for demos | Requirement | Global offline Demo Mode with banner, badges, source labels and deterministic datasets; switching clears the provider cache |
| 10 | No SPA fallback or API 404 handling for hosting | Deployment review | `server/worker.mjs`, `public/_redirects`, `public/api-404.json`, `netlify.toml`, `vercel.json` |
| 11 | Provider/console noise and missing fixtures in the browser suite | Audit run | GDELT, NASA APOD, media, weather, geocoding, USGS and Frankfurter fixtures where needed; tile noise filtered by request URL; timing fix for map fly-to before zoom check |

## 3. Implementation status by category

- **Implemented and tested locally:** provider adapters (Open-Meteo, Frankfurter, GDELT, USGS, NASA
  APOD), validation/retry/cache/stale logic, saved places, preferences, demo mode, demo intelligence
  engine, Daily Briefing, globe, map, routing, responsive overflow, settings reset and persistence.
- **Implemented but credential-dependent (not tested with real keys):** REST Countries v5 and OpenAQ
  worker routes; live AtlasPulse Intelligence and Daily Briefing routes (Python service, proxied by
  the Node worker when `INTELLIGENCE_SERVICE_URL` is set). Without keys they return
  `503 NOT_CONFIGURED`; the UI shows setup explanations or stays in Demo Mode.
- **Demo-only content:** country profiles, air-quality readings and AI answers without a configured
  server. Every such surface is marked as Demo data.
- **Hosting:** no host is connected and nothing was deployed. `server/worker.mjs` is the intended
  target runtime (Freebuff Sites / Cloudflare Worker style); `public/_redirects` (Netlify/Cloudflare
  Pages static), `netlify.toml` (Netlify) and `vercel.json` (Vercel) are optional alternatives. The
  worker's routes and fallback were called locally with a fake `ASSETS` binding; no configuration was
  verified on a real host. A local development server does not prove hosting fallback.
- **Live provider availability note:** `api.gdeltproject.org` did not resolve on the audit machine
  (`curl` failure, browser `ERR_NAME_NOT_RESOLVED`). The app's live GDELT client is implemented and
  earlier probes returned 200; browser checks use a fixture. NASA APOD returned 404 for today's entry
  before publication; the app shows a provider error with Retry.

## 4. Pages inspected

All 20 routed destinations were loaded by direct URL and by navigation:

`/`, `/dashboard`, `/my-dashboard`, `/news`, `/weather`, `/currency`, `/earthquakes`, `/map`,
`/countries`, `/air`, `/space`, `/assistant`, `/profile`, `/saved`, `/settings`, `/about`,
`/privacy`, `/terms`, `/dev/states`, `/does-not-exist`.

## 5. Verification results

### Build and static checks (2026-12-17)

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass, exit 0 |
| `npm run lint` | Pass, exit 0, 0 errors, 0 warnings |
| `npm test` | 14 files, 94 tests, all pass |
| `npm run build` | Pass, exit 0, built in 2.50 s; main 367.11 kB (115.41 kB gzip), map chunk 158.40 kB (47.06 kB gzip) |

### Browser suite (`scripts/verify-ui.mjs`)

Final run: **161 of 161 checks pass, 0 console errors** (exit 0). Failed-request diagnostics contained
only normal navigation aborts (in-flight Vite modules, provider calls and tiles). Coverage includes:

- Interaction: direct routes, sidebar navigation, landing anchors/footer, theme toggle, command
  palette (search, Enter, focus trap, Escape, recent searches), saved locations (add, reload, filter,
  edit, duplicate rejection, selector, default, delete, invalid input, geocoding), weather conversion,
  currency validation/conversion/contributors/swap, news filters and provider query, earthquake
  filters/sort/reset/chart, map add/fly-to and Leaflet zoom, NASA APOD image/video/failure/retry,
  AtlasPulse Intelligence demo answer/composer/briefing, offline Demo Mode sweep, settings reset and
  persistence, mobile drawer and landing menu.
- Key locations verified in demo/browser flows: Hyderabad, London, New York, Tokyo and Sydney are in
  the demo place/city dataset and are used by demo weather and place search. Direct live mocking of
  those five cities was not part of the browser suite; the suite verifies place search with a fixture
  and demo weather uses the demo city list.
- Globe: canvas renders, zoom in/out/reset controls, keyboard rotation, earthquake selection focuses
  the globe and shows the seismic readout, marker/label projection unit tests pass.
- Responsive: no horizontal overflow (≤ 1 px) on every route at 375, 768, 1024 and 1440 px.
- Direct route loading and refresh: every route returns HTTP 200 and the expected heading; the
  location reload and persistence checks pass.

### Worker and hosting checks (local module invocation only)

Confirmed with `server/worker.mjs` called directly with fake `ASSETS` / empty env:

- `/api/health` 200 and reports providers without secret values.
- Unknown `/api/*` returns JSON 404 with `application/json` content type.
- `/api/countries`, `/api/air`, `/api/intelligence`, `/api/briefing` return 503 `NOT_CONFIGURED` without keys.
- Invalid air coordinates 400; wrong method 405.
- SPA fallback serves `index.html` for `/dashboard`; static asset served as-is; missing file with
  extension 404; API routes work without `ASSETS`; non-API without `ASSETS` returns JSON 500.
- `dist/` contains `_redirects` and `api-404.json`; no secret values are in the build.

Not verified: any real host deployment (Netlify, Cloudflare Pages, Vercel or Freebuff Sites), real
credentialed provider calls, or a live AI model call. `api.gdeltproject.org` is unresolved locally.

### Security checks

- No `VITE_*` secret variables exist; only public settings (`VITE_TILE_URL`,
  `VITE_TILE_ATTRIBUTION`, `VITE_INTELLIGENCE_ENDPOINT`).
- No API keys in source, fixtures, `.env.example`, logs or `dist/` (placeholder names only).
- Server routes read secrets from the server env only and never return them; `/api/health` reports
  `configured` / `not_configured`.
- AI responses are validated; unknown `sourceId` facts are dropped; interpretation is separated.
- Browser storage holds only local preferences, places and history; no tracking is present.
- No live credential test was possible; see [SECURITY.md](../SECURITY.md) for the production checklist.

### Screenshots

Captured with Demo Mode on into `docs/screenshots/audit/` (14 files, viewport 1440×900; mobile
390×844), with 0 console or request problems from the capture script:

1. `01-global-dashboard.png` — global dashboard without saved places
2. `02-dashboard-saved-locations.png` — dashboard with saved locations
3. `03-globe-earthquake.png` — globe focused on an earthquake with seismic readout
4. `04-personal-dashboard.png` — personal dashboard with Daily Briefing
5. `05-news.png` — news explorer
6. `06-weather.png` — weather explorer
7. `07-currency.png` — currency converter
8. `08-earthquakes.png` — earthquake monitor
9. `09-world-map.png` — world map with saved places
10. `10-space.png` — space discovery (demo illustration)
11. `11-countries.png` — country explorer demo profile
12. `12-air-quality.png` — air quality demo view
13. `13-atlaspulse-intelligence.png` — AtlasPulse Intelligence demo mode
14. `14-mobile-dashboard.png` — mobile dashboard

Screenshots were visually spot-checked (globe/earthquake and intelligence captures reviewed).

## 6. Documentation and cleanup

- Updated: `README.md`, `ENVIRONMENT_VARIABLES.md`, `KNOWN_LIMITATIONS.md`, `TESTING.md`,
  `DEPLOYMENT.md`, `API_INTEGRATIONS.md`, `IMPLEMENTATION_STATUS.md`, `CHANGELOG.md`,
  `docs/AUDIT_REPORT.md`.
- Removed temporary scripts: `scripts/_audit-probe.mjs`, `scripts/_overflow-probe.mjs`,
  `scripts/_worker-smoke.mjs` (and temporary probe scripts created during this pass).
- Kept permanent tools: `scripts/verify-ui.mjs`, `scripts/capture.mjs`, `scripts/capture-audit.mjs`.
- The limited-run QA JSON files under `docs/qa/` are tracked earlier artefacts and were left unchanged.

## 7. Limitations

- No account service, database, durable cache or cross-device sync.
- No real deployment; hosting configuration not verified on a real host.
- REST Countries v5, OpenAQ v3 and live AI routes require keys and remain untested with credentials.
- GDELT live loading could not be verified locally because of DNS; browser checks use a fixture.
- Open-Meteo free tier is non-commercial; provider terms and media rights need review before release.
- Accessibility was not audited with assistive technology or automated contrast tools; touch,
  cross-browser and real-device checks are limited to the Playwright Chromium suite.
- Product name and domain are not cleared for trademark use.

## 8. Multi-language architecture addendum (2026-12-17)

Language distribution before this change: TypeScript/React frontend, JavaScript scripts and worker,
CSS. The AI backend was a JavaScript proxy/route block with no separate data-processing service.

Added: **Python** backend in `services/intelligence/` (standard library only, Python 3.10+). It is the
single owner of the live AtlasPulse Intelligence flow: collect public facts, build grounded prompts,
call an OpenAI-compatible model, validate JSON, drop ungrounded facts, and serve answers and the
Daily Briefing over HTTP. This is a real backend/AI task, not a demonstration script.

Boundaries and communication:

- Browser (TypeScript) sends `{question}` or `{type:"briefing"}` JSON to `VITE_INTELLIGENCE_ENDPOINT`.
  It can call the Python service directly (CORS via `ALLOWED_ORIGINS`) or call the Node worker.
- Node worker (`server/worker.mjs`) proxies `/api/intelligence` and `/api/briefing` to
  `INTELLIGENCE_SERVICE_URL` and preserves status and JSON. Without the URL it returns
  `503 NOT_CONFIGURED`. The duplicate JavaScript model/fact code was removed.
- Python calls public providers with `urllib`, then the model endpoint with the server-only key. Model
  keys exist only in the Python process environment. Responses match `src/features/intelligence/engine.ts`.
- Demo Mode in the browser is unchanged and never calls either server.

Tests and results:

- `python -m unittest discover -s services/intelligence/tests -t .`: 24 tests pass (facts, grounding,
  service flow, HTTP/CORS/errors), using fake transports only.
- `node --test server/worker.test.mjs`: 11 tests pass (health, 404/405, proxy, 502, body limits, SPA fallback).
- Local integration run: Python `/health` 200; CORS preflight 204 for `http://127.0.0.1:5173`; unconfigured
  `/api/intelligence` and `/api/briefing` return 503 through the worker proxy; invalid body returns 400.
- Browser → Python check: Vite on `:5174` with `VITE_INTELLIGENCE_ENDPOINT=http://127.0.0.1:8788/api/intelligence`
  and `ALLOWED_ORIGINS=http://127.0.0.1:5174`; asking a question in `/assistant` sent an OPTIONS preflight
  (204) and POST (503); the UI showed "The AtlasPulse Intelligence service is not configured on the
  server yet" and no Demo Mode banner appeared. The 503 network warnings were expected because no model
  is configured.
- No live model was called. No Python host was deployed. These are not verified with real credentials.

## 9. README and deployment-link audit (2026-12-17)

`README.md` was read end to end and every link, instruction, screenshot reference, documentation
reference and feature claim was checked. There were no badges in the README before or after this
audit.

- **Live deployment link:** GitHub repository metadata lists the homepage as
  `https://atlas-pulse-umber.vercel.app`. The README now preserves this URL in the header.
- **Unauthenticated verification:** `curl` on `/` and other paths returned `302` with
  `Location: https://vercel.com/sso-api?url=...`; an unauthenticated Chromium browser landed on
  `https://vercel.com/login` (title "Login – Vercel"). The deployment is protected by Vercel
  Authentication and is not publicly accessible. No Vercel credentials exist in the workspace, so the
  protection setting could not be changed here. The README and [DEPLOYMENT.md](../DEPLOYMENT.md) state
  this clearly and give the exact dashboard change: Vercel project → Settings → Deployment Protection →
  Vercel Authentication → **Standard Protection** (or off). This keeps previews protected while making
  production public.
- **README links:** 12 external links (Vercel docs, Open-Meteo pricing, Frankfurter docs/methodology/license,
  GDELT, USGS, NASA media guidelines, OSM tile policy, REST Countries, OpenAQ) returned HTTP 200/202;
  the Vercel deployment URL returned 302 to the SSO login (documented above). All internal file/folder
  links and anchors exist. The screenshot folder link `docs/screenshots/audit/` exists with 14 images.
- **Installation/run instructions:** Node/npm commands match `package.json`; new `npm run test:server`,
  `npm run test:python` and `python -m services.intelligence` match the added code. Python 3.10+ and
  standard library are stated.
- **Feature claims:** 20 routes, providers, Demo Mode, Python backend, worker proxy and hosting limits
  match the inspected code and tests. Live model, credentialed providers and public Vercel access are
  marked as untested or blocked.
- **Deployment state:** the earlier audit files (including `vercel.json`) are committed and pushed to
  `origin/main` as `c249592`; this pass's Python service, worker proxy and updated docs are uncommitted.
  The production URL was still protected (`302` to Vercel Authentication) after `c249592` reached
  `origin/main`, so the deployed page content could not be inspected.
