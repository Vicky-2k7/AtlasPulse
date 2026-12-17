# Implementation Status

Updated: 2026-12-17
Branch: `main` with the approved functional-improvements pass committed and pushed
Detail report: [docs/qa/functional-improvements-report.md](docs/qa/functional-improvements-report.md)

## Latest pass (approved and committed)

- [x] Fixed location-input focus loss: `Dialog` open effect now depends only on `open`; `onClose` is kept in a ref; auto-focus prefers `[data-autofocus]`. Parent rerenders (clock ticks, provider updates) no longer pull focus back to the first button.
- [x] Rewrote the location dialog with 300 ms debounced Open-Meteo suggestions, combobox/listbox keyboard navigation, loading/error/empty states, timezone/country/population display, duplicate \"Saved\" markers, manual coordinates and duplicate prevention.
- [x] Extended the central saved-location store with optional timezone, country, country code, admin1 and population; all pages share it.
- [x] Added live modeled air quality (Open-Meteo CAMS) with explicit \"Modeled estimate, not a station measurement\" labelling, AQI category helper and hourly chart. OpenAQ ground stations are optional via worker `/api/air` + `OPENAQ_API_KEY` + `VITE_AIR_STATIONS_ENDPOINT`; unconfigured state lists exact setup steps without failed requests.
- [x] Restored Country Intelligence with 250 live profiles from a pinned public REST Countries dataset snapshot (jsDelivr with raw GitHub fallback): search, region filter, comparison table, full profile fields, flags, attribution, snapshot/missing-data labels, loading/error/empty states.
- [x] Added live air and country integration to the global dashboard, personal dashboard and intelligence source registry.
- [x] Worker `/api/air` now fetches locations + latest measurements, normalizes PM2.5/PM10 and adds haversine distance; worker tests expanded to 12.
- [x] Added `migrations/0001_init.sql`, `scripts/setup.sh`, `scripts/test-all.sh`, `scripts/capture-qa.mjs`.
- [x] Updated UI copy (landing, about, privacy, sidebar), README and all affected docs.
- [x] Captured 8 live-mode browser screenshots in `docs/screenshots/qa/`.
- [x] Dashboard clock displays Indian Standard Time (`Asia/Kolkata`, 24-hour format, updating in real time); API timestamps and data logic are unchanged.
- [x] Removed website access links from README and docs; the Vercel deployment requires Vercel Authentication for all deployment URLs, including production.

## Earlier passes (committed at `c249592`)

- [x] Public feeds: Open-Meteo weather, Frankfurter rates, GDELT news, USGS earthquakes, NASA APOD, OpenStreetMap tiles.
- [x] Offline Demo Mode: global switch, banner, badges and labelled datasets for every provider.
- [x] AtlasPulse Intelligence demo engine, Python live backend `services/intelligence/` (24 tests with fake transports), Node worker proxy, static-host fallback files.
- [x] Globe, map, personal dashboard widgets, preferences, command palette, legal pages and responsive layouts.

## Verification (2026-12-17)

- [x] `npm run typecheck`: pass.
- [x] `npm run lint`: pass, 0 errors, 0 warnings.
- [x] `npm test`: 98 tests in 15 files pass.
- [x] `npm run test:server`: 12 tests pass.
- [x] `npm run test:python`: 24 tests pass.
- [x] `npm run build`: pass.
- [x] `node scripts/verify-ui.mjs`: 164 of 164 checks pass, 0 console errors, exit 0.
- [x] `node scripts/capture-qa.mjs`: exit 0 against real providers; focus held while typing Hyderabad; coordinates `17.38405, 78.45636`; timezone `Asia/Kolkata` visible; 8 screenshots saved.
- [x] Live probes: Open-Meteo geocoding, Open-Meteo Air Quality and jsDelivr REST Countries snapshot returned HTTP 200 on 2026-12-17.
- [x] Vercel production deployment requires sign-in: `/`, `/dashboard` and `/settings` return `302` to the Vercel authentication flow. All deployment URLs, including production, must stay protected.
- [ ] OpenAQ station key, optional REST Countries v5 server route and live AI model tested with real credentials.

## Eight-resource status

| Resource | Mode | Status |
| --- | --- | --- |
| Weather | Open-Meteo | Live, verified |
| News | GDELT Context 2.0 | Live code; DNS failed on audit machine, browser checks use fixture |
| Currency | Frankfurter v2 | Live, verified |
| Earthquakes | USGS FDSN | Live, verified |
| Air quality | Open-Meteo CAMS modeled estimate + optional OpenAQ stations | Modeled live, verified; OpenAQ optional, requires server key |
| Countries | REST Countries dataset snapshot (public) + optional v5 server route | Live, verified; optional v5 route untested |
| Space | NASA APOD WordPress feed | Live, verified |
| AI assistant | Built-in demo engine + optional Python service | Demo works without key; live model route untested |

## Remaining work before production release

- [ ] Keep Vercel Authentication enabled for all deployment URLs, including production, and keep deployment links out of the repository.
- [ ] Configure server secrets for OpenAQ, optional REST Countries v5 and the Python AI model; test live paths.
- [ ] Deploy the Python service to a Python host and set `VITE_INTELLIGENCE_ENDPOINT` or `INTELLIGENCE_SERVICE_URL`.
- [ ] Apply `migrations/0001_init.sql` to a D1 database if server persistence is enabled.
- [ ] Review provider terms/licences, run accessibility and cross-browser audits, and complete legal review.

No credentials were added to the frontend or repository. The approved changes were committed and pushed to `main` after manual review; Vercel deployment status is tracked in `DEPLOYMENT.md`.
