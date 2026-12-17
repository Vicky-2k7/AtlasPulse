# AtlasPulse — Functional Improvements, Location Intelligence & Multi-Language Architecture Report

Date: 2026-12-17
Branch: `main` with this pass approved after manual review and committed/pushed to GitHub on 2026-12-17.
Scope: location-input focus fix, live geocoding/search UX, central saved-location metadata, Air Quality audit, Country Intelligence restore, eight-resource audit, language boundaries, live browser QA, docs and screenshots.

## 1. Location-input focus bug — root cause and fix

**Root cause:** `src/components/ui/Dialog.tsx` ran its open effect with dependency `[open, onClose]`. Pages pass a fresh inline `onClose={() => setOpen(false)}` on every render. On live pages the parent rerenders frequently — the dashboard clock ticks every second and provider requests update state. Each rerender reran the effect cleanup (which restored `previousFocus`) and setup (which focused the first focusable element, the close/first button), moving the caret out of the city input while the user typed.

**Fix:** the open effect now depends only on `[open]`. `onClose` is stored in a ref updated in its own effect, and initial focus prefers `[data-autofocus]` then the first focusable element. Keyboard trapping and focus restoration on close are unchanged.

**Audit of other fields/dialogs:** the app has one shared modal `Dialog` (used by location add/edit and duplicate/confirm dialogs); text inputs on Weather/Air/Countries/Saved/Search are not inside that effect. The fix applies to every dialog; live browser checks confirmed focus stays in the city input while typing all seven test cities and while the dashboard clock ticks.

## 2. Location search and saved-location improvements

- `LocationDialog` now auto-searches Open-Meteo Geocoding with a 300 ms debounce as the user types (minimum 2 characters); no submit click is needed (the Search button remains for explicit lookup).
- ARIA combobox/listbox pattern with ArrowUp/ArrowDown, Enter, Escape; results show city, region, country, coordinates, IANA timezone and population. Duplicate saved coordinates show a "Saved" marker. Empty, loading, error and stale states are explicit.
- Selecting a result fills latitude, longitude and metadata (timezone, country, country code, admin1, population); manual coordinates remain available and validated. Duplicate coordinates are rejected.
- No Hyderabad special case exists in application code; Hyderabad is only one of the demo dataset entries; live search works for any place returned by Open-Meteo.
- Central store `src/features/saved/useSavedLocations.ts` (version 2) now keeps optional timezone/country/countryCode/admin1/population and is shared by Dashboard, Globe, World Map, Weather, Air Quality, Personal Dashboard, Saved Locations and the AI assistant context.
- Location search results are cached in memory for 24 h via the shared provider client.

## 3. Air Quality audit and result

- **Modeled estimates (live, default):** Open-Meteo Air Quality API (`air-quality-api.open-meteo.com`), based on the CAMS global model. No key. The page displays PM2.5, PM10, US AQI, ozone, NO2 and an hourly PM2.5/PM10 chart. Every reading is labelled **"Modeled estimate, not a station measurement."** The US AQI category uses the provider's `us_aqi` value only.
- **Ground-station measurements (optional):** OpenAQ v3 via the Node worker `GET /api/air?lat=&lon=&radius=`. Exact credentials: server-only `OPENAQ_API_KEY` (`X-API-Key`) and optional `OPENAQ_BASE_URL`; expose the same-origin route to the browser with `VITE_AIR_STATIONS_ENDPOINT=/api/air` (never put the key in a `VITE_*` variable). The worker fetches nearby locations and each location's latest readings, normalizes PM2.5/PM10 and computes distance. When not configured, the station panel says not configured, lists the setup steps and sends no failed request; it never presents modeled data as station data.
- **Demo Mode:** labelled sample reading and chart; never shown as live.
- **Status:** modeled live verified on 2026-12-17 (Hyderabad PM2.5/PM10/AQI returned and rendered); OpenAQ route unit-tested with a fake upstream but **not tested with a real key**.

## 4. Country Intelligence — restored

- Live source: pinned public REST Countries dataset snapshot `countriesV3.1.json` (commit `bfadee4f951682c29970e53677707bc558e80b74`, ODbL 1.0) from jsDelivr, with raw GitHub fallback and 24 h memory cache. 250 profiles. No key required. (The smaller `world-countries` npm package was rejected after live QA showed it lacks population and timezones.)
- Fields: name and official name, flag emoji and flag image, capital, population, area (km²), region/subregion, languages, currencies, timezones, calling codes, borders, coordinates.
- Features: text search by name/ISO code/capital/language/currency, region filter, comparison table, full profile card, source attribution, snapshot/estimate notes, missing-data dashes, loading/error/empty states with retry.
- Optional override: `VITE_COUNTRIES_ENDPOINT=/api/countries` + server `RESTCOUNTRIES_API_KEY` (v5). Implemented but untested with a real key; public dataset is the default.
- Dashboard, personal dashboard and intelligence source list now treat countries as a live source.

## 5. Eight-resource status

| Resource | Provider | Live / Demo | Status 2026-12-17 |
| --- | --- | --- | --- |
| Weather | Open-Meteo Forecast | Live; Demo labelled | Live, verified in browser |
| News | GDELT Context 2.0 | Live; Demo labelled | Live code; DNS failed on audit machine, browser checks use fixture |
| Currency | Frankfurter v2 | Live; Demo labelled | Live, verified in browser |
| Earthquakes | USGS FDSN | Live; Demo labelled | Live, verified in browser |
| Air quality | Open-Meteo Air Quality (CAMS modeled) + optional OpenAQ v3 stations | Modeled live; optional station source; Demo labelled | Modeled live verified; OpenAQ optional, requires server key, untested with key |
| Countries | REST Countries public dataset snapshot + optional v5 server route | Live; Demo labelled | Live, verified (250 profiles); optional v5 route untested with key |
| Space | NASA APOD WordPress feed | Live; Demo labelled | Live, verified in browser (today's 404 before publication handled) |
| AI assistant / Daily Briefing | Built-in demo engine + optional Python service | Demo default; live via endpoint | Demo verified; live model route untested, no real model called |

No demo/mocked module is described as fully live; Demo Mode stays labelled on every surface.

## 6. Multi-language architecture (meaningful, not file-count filler)

| Language | Where | Purpose |
| --- | --- | --- |
| TypeScript + React | `src/` | SPA UI, provider clients/validation/cache, shared saved-location store, demo data, intelligence boundary |
| JavaScript (Node/Worker) | `server/worker.mjs` | Optional same-origin runtime: SPA fallback, `/api/health`, `/api/air` (OpenAQ normalization + haversine), `/api/countries`, intelligence proxy; permanent tests in `server/worker.test.mjs` |
| Python 3 (standard library) | `services/intelligence/` | Live AI backend: fetch public facts, grounded prompt building, OpenAI-compatible model call, JSON validation/source grounding, HTTP API with CORS; 24 tests with fake transports |
| SQL (Cloudflare D1 / SQLite) | `migrations/0001_init.sql` | Target persistent schema for users, preferences, saved locations (with metadata), widgets, AI history, cache/usage, countries (with calling codes), news/earthquake snapshots, `air_quality_hourly` (modeled vs station), rate limits |
| JavaScript (Node) | `scripts/verify-ui.mjs`, `scripts/capture-audit.mjs`, `scripts/capture-qa.mjs` | Playwright browser verification and live/demo screenshot capture |
| Bash | `scripts/setup.sh`, `scripts/test-all.sh` | Local setup and full check runner (typecheck, lint, unit, worker, Python, build, optional browser suite) |

Communication: Browser → public providers over HTTPS JSON; Browser → worker for optional keyed routes and intelligence proxy; Worker → Python over HTTP JSON when `INTELLIGENCE_SERVICE_URL` is set; Python → public facts/model with server-only credentials. No key is ever read by the browser; all secret-bearing variables are server-only.

## 7. Files created or modified

**Created**
- `src/lib/airQuality.ts`, `src/lib/airQuality.test.ts`
- `migrations/0001_init.sql`
- `scripts/setup.sh`, `scripts/test-all.sh`, `scripts/capture-qa.mjs`
- `docs/screenshots/qa/01-location-suggestions.png` … `08-mobile-air-quality.png`
- `docs/qa/functional-improvements-report.md` (this report)

**Modified**
- `src/components/ui/Dialog.tsx`
- `src/features/saved/useSavedLocations.ts`
- `src/features/locations/LocationDialog.tsx`
- `src/features/data/providers.ts`, `src/features/data/providers.test.ts`
- `src/features/demo/demoData.ts`
- `src/features/dashboard/useDashboardData.ts`, `src/features/dashboard/widgets.ts`
- `src/features/intelligence/engine.ts`
- `src/pages/AirQuality.tsx`, `src/pages/Countries.tsx`, `src/pages/Dashboard.tsx`, `src/pages/MyDashboard.tsx`, `src/pages/SavedLocations.tsx`, `src/pages/Weather.tsx`
- `src/pages/Landing.tsx`, `src/pages/About.tsx`, `src/pages/Privacy.tsx`, `src/components/layout/Sidebar.tsx`
- `server/worker.mjs`, `server/worker.test.mjs`
- `scripts/verify-ui.mjs`
- `README.md`, `ARCHITECTURE.md`, `API_INTEGRATIONS.md`, `ENVIRONMENT_VARIABLES.md`, `.env.example`, `DATABASE_SCHEMA.md`, `KNOWN_LIMITATIONS.md`, `TESTING.md`, `IMPLEMENTATION_STATUS.md`, `CHANGELOG.md`

## 8. Verification and test results

| Check | Result |
| --- | --- |
| `npm run typecheck` (`tsc -b`) | Pass |
| `npm run lint` (`eslint .`) | Pass, 0 errors/warnings |
| `npm test` | 98 tests in 15 files pass |
| `npm run test:server` | 12 tests pass |
| `npm run test:python` | 24 tests pass |
| `npm run build` | Pass |
| `node scripts/verify-ui.mjs` | 164/164 checks pass, 0 console errors, exit 0 |
| `node scripts/capture-qa.mjs` (live providers) | Exit 0; focus held typing Hyderabad; lat `17.38405`, lon `78.45636`, timezone `Asia/Kolkata` visible; 8 screenshots; no page errors |
| Live probes (curl) | Geocoding 200; Air Quality 200; REST Countries snapshot 200 (~1.47 MB); flagcdn 200 |
| Credentials/secret scan | No keys in source/build; `.env.example` placeholders only; keys only documented as server-side env names |

Playwright coverage added: continuous typing for Hyderabad, Bangalore, New Delhi, New York, London, Tokyo, Sydney with delayed suggestions while focus is asserted; keyboard selection; save/edit/delete/persistence/reload; cross-page sync across Weather, Air, Map, Dashboard and Personal Dashboard; dashboard clock tick does not steal dialog focus; live modeled air quality with CAMS label/AQI; unconfigured OpenAQ setup state; live country explorer search/profile/comparison/filter/error states.

## 9. Required credentials and where to configure them

| Capability | Variables | Where |
| --- | --- | --- |
| OpenAQ ground-station readings (optional) | `OPENAQ_API_KEY`, optional `OPENAQ_BASE_URL` (server); `VITE_AIR_STATIONS_ENDPOINT=/api/air` (public) | Worker secret store / `.env.local` (server) and public build env for the route path |
| REST Countries v5 server route (optional) | `RESTCOUNTRIES_API_KEY`, optional `RESTCOUNTRIES_BASE_URL` (server); `VITE_COUNTRIES_ENDPOINT=/api/countries` (public) | Worker secret store / `.env.local` (server) and public build env |
| Live AI answers / Daily Briefing | `INTELLIGENCE_API_URL`, `INTELLIGENCE_API_KEY`, `INTELLIGENCE_MODEL` (Python); `VITE_INTELLIGENCE_ENDPOINT` (public) or worker `INTELLIGENCE_SERVICE_URL` | Python host env; public build env or worker secret |
| Weather, geocoding, modeled air quality, public country dataset, currency, news, earthquakes, APOD, tiles | None | Public endpoints; Open-Meteo free tier is non-commercial with attribution |

Never place any key in `VITE_*`, browser source, localStorage or chat.

## 10. Screenshots (live providers)

Captured by `scripts/capture-qa.mjs` against `http://127.0.0.1:5173` with no provider fixtures:

- `docs/screenshots/qa/01-location-suggestions.png` — typing Hyderabad, live suggestions including Telangana/India and Pakistani Hyderabad, focus retained.
- `02-location-resolved.png` — selected place with coordinates and timezone (`Asia/Kolkata`).
- `03-saved-locations.png` — saved place with metadata.
- `04-weather-live.png` — live weather for Hyderabad with timezone from saved place.
- `05-air-quality-modeled.png` — modeled CAMS air quality, US AQI category, chart, separate OpenAQ setup section.
- `06-countries-live.png` — live country dataset, India profile with population, area, timezones, calling codes, borders.
- `07-dashboard-live.png` — global dashboard with live weather, modeled air quality, countries, quakes, currency and globe.
- `08-mobile-air-quality.png` — 390 px mobile view of live air quality.

## 11. Remaining limitations

- The approved changes are committed and pushed to `main`. Vercel deployment and protection status are verified separately; if the public URL still redirects to the Vercel login page, Deployment Protection must be changed in the Vercel dashboard.
- OpenAQ station measurements, optional REST Countries v5 route and live AI model are untested with real credentials.
- `api.gdeltproject.org` did not resolve on this machine during the audit; GDELT browser tests use a fixture.
- Country figures come from a static snapshot and can lag current estimates; the UI labels them as a snapshot.
- Saved places/preferences remain browser-local (localStorage); `migrations/0001_init.sql` is the target schema and is not applied to any database yet.
- Python AI service is localhost-tested only; no Python host is configured.
- No screen-reader/contrast/cross-browser audit beyond the existing viewport and keyboard checks; provider terms and trademark review remain release gates.
