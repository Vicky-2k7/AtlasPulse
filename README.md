# AtlasPulse

AtlasPulse is a global intelligence and discovery web app. Public sources power the weather, place lookup, exchange-rate, news, earthquake and astronomy views. Each provider result is validated, cached in memory for a bounded time, attributed, and marked stale if an expired response is shown after a source failure.

**Live deployment:** [atlas-pulse-umber.vercel.app](https://atlas-pulse-umber.vercel.app) is the Vercel production URL for this repository. On 2026-12-17 an unauthenticated browser was redirected to the Vercel login, so the deployment currently requires Vercel Authentication. See [Public Vercel deployment](DEPLOYMENT.md#2-public-vercel-deployment) for the one project-setting change that makes it public while keeping previews protected.

**Current stage:** functional frontend prototype with live public data, an offline Demo Mode and an AtlasPulse Intelligence assistant. The previous audit work is committed as `c249592` on `main`; this pass adds the Python service, worker proxy and doc updates (uncommitted). The live AI backend is a separate Python service (`services/intelligence/`); its model call needs server-side credentials and was not tested with real credentials. Country profiles (REST Countries v5) and air-quality measurements (OpenAQ v3) also need server-side keys and remain unavailable in live mode until configured.

## What is implemented

- 20 routed destinations: landing page, dashboard, personal dashboard, news, weather, currency, earthquakes, world map, countries, air quality, space, AtlasPulse Intelligence, profile, saved locations, settings, about, privacy, terms, state gallery and not-found page.
- Open-Meteo weather forecasts and explicit place search; Celsius/Fahrenheit preference.
- Frankfurter daily reference rates, conversion, major-pair table and a 30-day series.
- GDELT Context news search with topic, time-window, country and domain filters.
- USGS earthquake filters, sorting, statistics, charts, a map layer and globe selection.
- NASA APOD date lookup with resolved image/video/embed media, credit and the official entry link.
- Interactive Earth globe with zoom, rotation, fly-to place and fly-to earthquake behaviour.
- OpenStreetMap map tiles, attribution, saved-place markers and an earthquake layer.
- Local saved-place management, duplicate prevention, dashboard layout, theme, units and search history.
- **Offline Demo Mode** (`Settings → Offline demo mode`): a global switch that replaces every provider adapter with deterministic sample data. A banner, badges and source labels mark demo data on every surface. It makes no external data requests.
- **AtlasPulse Intelligence**: a provider-independent assistant and a Daily Briefing on the personal dashboard. Without a configured server endpoint it answers in Demo Mode from the built-in dataset, clearly labelled, and calls no AI model.
- **Python intelligence backend** (`services/intelligence/`): grounded fact collection from public sources, OpenAI-compatible model calls, response validation and the HTTP API that serves live answers and briefings. Standard library only.
- **Optional Node worker** (`server/worker.mjs`): serves the SPA with fallback, handles credentialed countries/air routes, proxies intelligence requests to the Python service, and returns JSON 404/405 responses.
- Static-host fallback files for Netlify, Cloudflare Pages and Vercel (`public/_redirects`, `public/api-404.json`, `netlify.toml`, `vercel.json`).
- Loading, empty, error, retry, source and freshness states; no fabricated live values.
- Responsive layouts, keyboard navigation, focus containment and a reduced-motion preference.

## Languages and how the components communicate

| Part | Language | Role |
| --- | --- | --- |
| `src/` | TypeScript + React | Browser UI, provider clients, local state, Demo Mode and the Demo Intelligence engine |
| `server/worker.mjs` | JavaScript (Node/Worker) | Optional same-origin runtime: static SPA fallback, `/api/health`, `/api/countries`, `/api/air`, proxy for intelligence |
| `services/intelligence/` | Python 3 (standard library) | Live AI backend: fetch public facts, build grounded prompts, call the model, validate output, serve answers and briefings |
| `scripts/` | JavaScript (Node) | Playwright browser verification and screenshot capture |
| `services/intelligence/tests/`, `src/**/*.test.*`, `server/worker.test.mjs` | Python + TypeScript + Node test runner | Unit, contract and browser tests |

Communication paths:

1. **Browser → public providers (live mode):** direct HTTPS JSON calls for weather, geocoding, currency, news, earthquakes, APOD and map tiles. Demo Mode replaces these adapters with local data and makes no requests.
2. **Browser → AtlasPulse Intelligence:** the browser POSTs JSON `{question}` or `{type:"briefing"}` to `VITE_INTELLIGENCE_ENDPOINT`. The response shape is defined in `src/features/intelligence/types.ts` and validated by `src/features/intelligence/engine.ts`.
   - Point `VITE_INTELLIGENCE_ENDPOINT` at the Python service (`http://127.0.0.1:8788/api/intelligence` locally) for a direct cross-origin call. The Python service sets CORS for `ALLOWED_ORIGINS`.
   - Or point it at the Node worker (`/api/intelligence` in production) and set the worker's `INTELLIGENCE_SERVICE_URL` to the Python service origin. The worker forwards the JSON body and status; no CORS is needed.
3. **Worker → Python:** `server/worker.mjs` proxies `/api/intelligence` and `/api/briefing` to the Python service over HTTP JSON and returns `503 NOT_CONFIGURED` when `INTELLIGENCE_SERVICE_URL` is not set.
4. **Python → providers/model:** the Python service fetches GDELT, USGS, Frankfurter and NASA APOD facts, then calls an OpenAI-compatible chat completions endpoint with server-only credentials. Facts with unknown source ids are dropped before the response returns.

If `VITE_INTELLIGENCE_ENDPOINT` is empty, the browser uses the built-in deterministic Demo Mode and never calls the worker or Python service.

## Run it

Requirements: Node 20+ (built with Node 25) and npm; Python 3.10+ for the optional intelligence backend.

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck  # tsc -b
npm run lint       # eslint .
npm test           # vitest run
npm run build      # production build in dist/
npm run test:server  # node --test server/worker.test.mjs
npm run test:python  # python -m unittest discover -s services/intelligence/tests -t .
```

### Run the Python intelligence service (optional, live AI)

```bash
# from the repository root; no pip install is needed (standard library only)
python -m services.intelligence
# default: http://127.0.0.1:8788
```

To enable live answers instead of Demo Mode, set server-only variables on the Python service (`INTELLIGENCE_API_URL`, `INTELLIGENCE_API_KEY`, `INTELLIGENCE_MODEL`) and start Vite with the endpoint:

```bash
VITE_INTELLIGENCE_ENDPOINT=http://127.0.0.1:8788/api/intelligence npm run dev
```

Without those model variables, the service starts and `/health` reports `model.configured: false`; answer and briefing requests return `503 NOT_CONFIGURED`. See [services/intelligence/README.md](services/intelligence/README.md) for API details, CORS and the worker-proxy option.

With the Vite server running at `127.0.0.1:5173`, run the browser interaction suite:

```bash
node scripts/verify-ui.mjs
```

Set `BASE_URL` to test another origin. The suite uses provider fixtures for deterministic interactions; live provider probes are recorded in [API_INTEGRATIONS.md](API_INTEGRATIONS.md). To capture the audit screenshot set in Demo Mode:

```bash
node scripts/capture-audit.mjs   # writes docs/screenshots/audit/
```

## Architecture and data

The browser app uses React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 7 and Leaflet. Provider clients live in `src/features/data/`. In live mode the UI calls public APIs directly from the browser. The provider cache is bounded to 100 in-memory entries and is cleared on a full application restart. It is not a durable cache.

Public browser settings are limited to `VITE_TILE_URL`, `VITE_TILE_ATTRIBUTION` and `VITE_INTELLIGENCE_ENDPOINT`. Never put provider credentials in a `VITE_` variable. Server-only secrets are read by `server/worker.mjs` and the Python service. See [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md).

## Hosting

No deployment was made during this pass and no hosting account is connected in this repository. The Vercel production URL above is the existing public portfolio deployment, but it is currently protected by Vercel Authentication. The earlier audit work, including `vercel.json` (SPA fallback and JSON 404 for unknown `/api/*` paths), is committed as `c249592` on `main`; this pass's Python service, worker proxy and doc updates are uncommitted.

The intended worker runtime is a Cloudflare Worker style environment (Freebuff Sites, see [ARCHITECTURE.md](ARCHITECTURE.md)); `server/worker.mjs` serves the built SPA, optional `/api/*` routes and the proxy to the Python service. `public/_redirects` (copied to `dist/_redirects`) works for Netlify or Cloudflare Pages static hosting, and `netlify.toml` adds Netlify headers. The Python service needs a Python host (or worker proxy) for live AI; it is not part of the static bundle. All fallbacks serve `index.html` for app routes, keep `/api/*` out of the SPA and return a JSON 404 for unknown API routes. Worker and Python logic were tested locally; none of the configurations was verified on a real host. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Documents

- [Audit report](docs/AUDIT_REPORT.md)
- [Python intelligence service](services/intelligence/README.md)
- [Product audit and implementation plan](docs/qa/product-audit.md)
- [Interaction audit](docs/qa/interaction-audit.md)
- [Implementation status](IMPLEMENTATION_STATUS.md)
- [Changelog](CHANGELOG.md)
- [Testing evidence and limitations](TESTING.md)
- [API integrations, provider behavior and terms](API_INTEGRATIONS.md)
- [Environment variables and server secrets](ENVIRONMENT_VARIABLES.md)
- [Deployment and SPA fallback](DEPLOYMENT.md)
- [Known limitations](KNOWN_LIMITATIONS.md)
- [Architecture](ARCHITECTURE.md)
- [Security notes](SECURITY.md)
- [Screenshots](docs/screenshots/audit/)

## Known limitations

- Country search and OpenAQ air measurements need server-side keys; they are not connected in live mode. Demo Mode shows labelled sample content for country and air views.
- Live AI answers need model credentials on the Python service; the live model path is untested with real credentials. Demo Mode works without any key.
- The public Vercel deployment currently requires Vercel sign-in until Deployment Protection is changed for production.
- Public provider calls run in the browser in live mode. There is no account service, database, durable cache or cross-device sync.
- Open-Meteo's free tier is non-commercial. Commercial usage, attribution and every provider's current terms need review before release.
- Saved places are geocoded only when the user explicitly searches; no automatic or background location tracking occurs.
- Provider availability, public quotas and licensing can change; inspect the current provider terms before deployment.
- `api.gdeltproject.org` did not resolve on the audit machine; browser checks use a GDELT fixture. The live path is implemented and was probed in earlier checks.
- The product name and domain have not been cleared for trademark use.

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for the release checklist and provider-specific setup requirements.
