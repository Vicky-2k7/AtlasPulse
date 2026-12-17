# Testing

Updated 2026-12-17 · Branch `main` at `c249592` with uncommitted Python service, worker proxy and doc updates

## 1. Commands

```bash
npm run typecheck    # tsc -b, strict
npm run lint         # eslint . (zero warnings allowed)
npm test             # vitest run (TypeScript unit/component tests)
npm run test:server  # node --test server/worker.test.mjs
npm run test:python  # python -m unittest discover -s services/intelligence/tests -t .
npm run build        # tsc -b && vite build
node scripts/verify-ui.mjs      # Playwright, needs the Vite dev server
node scripts/capture-audit.mjs  # audit screenshots, needs the Vite dev server
```

`BASE_URL` overrides the default `http://127.0.0.1:5173` for the browser scripts. The Python command uses `python`; use `python3` or `py` on systems where that is the launcher.

## 2. Results (2026-12-17)

| Check | Result |
| --- | --- |
| TypeScript (`tsc -b`) | Pass, 0 errors |
| ESLint (`eslint .`) | Pass, 0 errors, 0 warnings |
| Vitest | 94 tests in 14 files, all pass |
| Node worker tests | 11 tests, all pass |
| Python service tests | 24 tests, all pass |
| Production build | Pass; main 367.11 kB (115.41 kB gzip), map chunk 158.40 kB (47.06 kB gzip) |
| Playwright UX suite | 161 of 161 checks pass, 0 console errors |
| Screenshots | 14 audit screenshots captured, 0 problems |
| Python service + worker proxy | Local run: `/health` 200, CORS preflight 204, unconfigured `/api/intelligence` 503 through worker proxy, bad body 400 |
| Browser → Python cross-origin | Vite on `:5174` with `VITE_INTELLIGENCE_ENDPOINT` set: preflight 204, POST 503, UI error shown, Demo Mode banner absent |

## 3. TypeScript unit and component tests (14 files, 94 tests)

- `src/App.test.tsx` — every route renders its own heading, plus the 404 and the state gallery.
- `src/components/globe/projection.test.ts` — globe projection math, marker and label placement, Sydney land polygon.
- `src/components/ui/Provenance.test.tsx` — source, freshness and demo badges.
- `src/features/data/client.test.ts` — provider errors, retry, caching and stale fallback.
- `src/features/data/providers.test.ts` — provider response validation and normalization; APOD `hdurl`, video source and `og:image` resolution; offline demo responses.
- `src/features/data/useProviderData.test.tsx` — loading/ready/error states and the Demo Mode change event.
- `src/features/demo/demoData.test.ts` — deterministic demo datasets for weather, currency, news, earthquakes, APOD, places, countries and air.
- `src/features/intelligence/engine.test.ts` — demo answers, Daily Briefing, question validation and live response parsing.
- `src/features/locations/locationForm.test.ts` — coordinate and name validation.
- `src/features/preferences/usePreferences.test.tsx` — preference defaults, updates, persistence and Demo Mode preference.
- `src/features/saved/useSavedLocations.test.tsx` — saved-place store, selection, default, migration and removal.
- `src/features/search/searchIndex.test.ts` — local search ranking and matching.
- `src/lib/weather.test.ts` — weather-code labels.
- `src/theme/ThemeProvider.test.tsx` — default theme, toggle and persistence.

## 4. Node worker tests (`server/worker.test.mjs`, 11 tests)

Uses the built-in `node:test` runner with no network calls.

- Health lists providers and reports unconfigured services without secrets; `INTELLIGENCE_SERVICE_URL` marks intelligence configured.
- Unknown `/api/*` returns JSON 404.
- Countries/air return safe 503/400/405 responses without keys.
- Intelligence returns 503 `NOT_CONFIGURED` without a service URL; wrong method 405; empty body 400; oversized body 413.
- Intelligence proxies JSON to the Python service and preserves status/body for `/api/intelligence` and `/api/briefing`.
- Unreachable Python service or non-JSON response returns 502 `UPSTREAM_ERROR`.
- Static assets, SPA fallback, missing-file 404, API 404 and missing `ASSETS` 500 behave as expected.

## 5. Python service tests (`services/intelligence/tests/`, 24 tests)

Uses `unittest` with injected fake transports; no external network calls and no model key.

- **`test_facts.py`** — collects all four public sources in order with expected summaries, URLs and timeouts; failed or empty sources go to `unavailable` with no invented facts; empty USGS gives the explicit no-events statement; malformed shapes become unavailable.
- **`test_grounding.py`** — prompts include facts, source ids and question/briefing instructions; answer parsing keeps only facts with known `sourceId`s, limits follow-ups and uses context sources; briefing parsing filters sections, maps unknown sources to a valid fallback and rejects wrong shapes.
- **`test_service.py`** — health hides the key; unconfigured service returns 503 without making calls; question validation returns 400; a configured run sends the model request with `Authorization: Bearer …`, model name, temperature, JSON response format and grounded prompt; partial source failure still answers; model failure or invalid JSON returns 502; briefing returns validated sections.
- **`test_http.py`** — real local threaded HTTP server: `/health` and `/api/health` 200 JSON with no-store/nosniff headers; unconfigured POST returns JSON 503; invalid JSON/body 400; unknown route 404; wrong method 405; CORS preflight and response headers allow only configured origins; configured answer, `{type:"briefing"}` and `/api/briefing` return live-shaped JSON.

## 6. Browser checks (`scripts/verify-ui.mjs`, 161 checks)

The suite runs in Chromium against the Vite dev server with provider fixtures and fails on any page error or unexpected console error. Tile-provider load noise is filtered by request URL; failed requests are still listed in the output for inspection.

Coverage includes:

1. Direct URL loading and page refresh for all 20 routes (HTTP 200 and expected `h1`), including legal pages, `/dev/states` and the 404 route.
2. Sidebar navigation for all 15 nav routes; landing anchors and footer links.
3. Theme toggle and persistence.
4. Command palette: `Ctrl+K`, search, Enter before debounce, honest empty state, Shift+Tab/Tab focus containment (with recent searches present), Escape close and focus restore.
5. Saved locations: add with coordinates, reload persistence, second place without coordinates, filter/edit/clear filter, duplicate rejection, selector change, default and delete fallback, invalid coordinates, geocoding search fills coordinates.
6. Weather provider data, Celsius/Fahrenheit conversion, condition label and hourly chart.
7. Preferences: distance unit, phase labels, reduced motion, persistence.
8. Currency validation, conversion with provider rate, contributor disclosure, swap and chart.
9. News window, invalid country/domain rejection, GDELT query and timespan from filters, clear search and topic tabs.
10. Countries setup state without demo; Air quality setup state without a dead station search.
11. NASA APOD date request, resolved `hdurl` image (not article URL), video entry handled, provider failure + bounded retry + manual retry.
12. AtlasPulse Intelligence demo answer, labelled facts/sources, disclaimer, composer send and new conversation; Daily Briefing demonstration label.
13. USGS earthquake filters, sorting, reset, chart and map layer.
14. Map add/fly-to, Leaflet zoom controls change tile zoom, saved markers.
15. Offline Demo Mode sweep: Settings switch, global banner, dashboard, countries, weather local time, air quality, and turn off again.
16. Settings reset defaults, clear search history (recent search persisted), reset all local data with cancel and confirm.
17. Mobile drawer navigation and landing mobile menu.
18. No horizontal overflow (≤ 1 px) on every route at 375, 768, 1024 and 1440 px.

Fixtures: GDELT, NASA APOD, APOD media, Open-Meteo weather/geocoding, USGS, Frankfurter and a tiny video response are answered with deterministic route fixtures. The suite does not prove external provider availability.

## 7. Screenshots

`scripts/capture-audit.mjs` captures 14 viewport screenshots with Demo Mode on into `docs/screenshots/audit/`:

`01-global-dashboard`, `02-dashboard-saved-locations`, `03-globe-earthquake`, `04-personal-dashboard`, `05-news`, `06-weather`, `07-currency`, `08-earthquakes`, `09-world-map`, `10-space`, `11-countries`, `12-air-quality`, `13-atlaspulse-intelligence`, `14-mobile-dashboard`.

Older sets remain in `docs/screenshots/` and `docs/screenshots/redesign/`.

## 8. Manifest and link audit

- `README.md` internal links and screenshot folder checks: see [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md).
- Vercel deployment check on 2026-12-17: `https://atlas-pulse-umber.vercel.app` returned 302 to `vercel.com/sso-api` and an unauthenticated browser landed on the Vercel login page. The deployment is not publicly accessible until protection is changed. See [DEPLOYMENT.md](DEPLOYMENT.md#2-public-vercel-deployment).

## 9. Deliberate limits and environment notes

- `api.gdeltproject.org` did not resolve on the audit machine; browser checks use the GDELT fixture. The Python fact collector uses the same source and was tested only with fake transport here.
- Credentialed providers (REST Countries v5, OpenAQ v3) and the live AI model route could not be tested without keys. Only their unconfigured 503/JSON behaviour and (for the worker/Python) configured code paths with fake transports were tested.
- No live model was called. The Python HTTP server was tested on localhost only, not on a public host.
- A browser smoke check against the local Python service with no model configured confirmed the cross-origin preflight (204) and the visible server-not-configured error (503). The successful live-answer path was covered only by unit/HTTP tests with fake transports.
- No real hosting target was available; hosting fallback was checked by reading the files and calling the worker module locally.
- Vision, colour contrast and motion are reviewed by screenshot and token choice; no automated axe run exists.
- Touch gestures beyond the drawer are not tested. No test weakens an assertion to pass.
