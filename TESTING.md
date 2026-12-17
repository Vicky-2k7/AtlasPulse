# Testing

Updated 2026-12-17 · Audit branch `codex/atlaspulse-functional-upgrade`

## 1. Commands

```bash
npm run typecheck   # tsc -b, strict
npm run lint        # eslint . (zero warnings allowed)
npm test            # vitest run
npm run build       # tsc -b && vite build
node scripts/verify-ui.mjs      # Playwright, needs the dev server
node scripts/capture-audit.mjs  # audit screenshots, needs the dev server
```

`BASE_URL` overrides the default `http://127.0.0.1:5173`.

## 2. Final results (2026-12-17)

| Check | Result |
| --- | --- |
| TypeScript (`tsc -b`) | Pass, 0 errors |
| ESLint (`eslint .`) | Pass, 0 errors, 0 warnings |
| Vitest | 94 tests in 14 files, all pass |
| Production build | Pass in 2.50 s; main 367.11 kB (115.41 kB gzip), map chunk 158.40 kB (47.06 kB gzip), 62 assets in `dist/` |
| Playwright UX suite | 161 of 161 checks pass, 0 console errors |
| Screenshots | 14 audit screenshots captured, 0 problems |

## 3. Unit and component tests (14 files, 94 tests)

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

## 4. Browser checks (`scripts/verify-ui.mjs`, 161 checks)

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

## 5. Local worker checks

During the audit, `server/worker.mjs` was called directly with fake `ASSETS` and empty `env` objects. Confirmed locally: `/api/health` 200 without secrets; unknown `/api/*` JSON 404; `/api/countries`, `/api/air`, `/api/intelligence`, `/api/briefing` 503 `NOT_CONFIGURED` without keys; invalid air coordinates 400; wrong method 405; SPA fallback to `index.html` for `/dashboard`; static assets served as-is; missing file with extension 404; API routes handled without `ASSETS`; missing `ASSETS` on a non-API path 500. These checks used the module directly, not a real host. The temporary smoke scripts were removed.

## 6. Screenshots

`scripts/capture-audit.mjs` captured 14 viewport screenshots with Demo Mode on into `docs/screenshots/audit/`:

`01-global-dashboard`, `02-dashboard-saved-locations`, `03-globe-earthquake`, `04-personal-dashboard`, `05-news`, `06-weather`, `07-currency`, `08-earthquakes`, `09-world-map`, `10-space`, `11-countries`, `12-air-quality`, `13-atlaspulse-intelligence`, `14-mobile-dashboard`.

Older sets remain in `docs/screenshots/` and `docs/screenshots/redesign/`.

## 7. Deliberate limits and environment notes

- `api.gdeltproject.org` did not resolve on the audit machine, so news and dashboard checks use the GDELT fixture. Other public providers returned valid responses during probes; the dashboard APOD fixture also keeps the suite independent of today's NASA publication time.
- Credentialed providers (REST Countries v5, OpenAQ v3) and the live AI model route could not be tested without keys. Only their unconfigured 503/JSON behaviour was tested.
- No real hosting target was available; hosting fallback was checked by reading the files and calling the worker module locally.
- Vision, colour contrast and motion are reviewed by screenshot and token choice; no automated axe run exists.
- Touch gestures beyond the drawer are not tested. No test weakens an assertion to pass.
