# Implementation Status

Updated: 2026-12-17
Baseline: `bbba40140e0c26c9147af4ec728e67d99e85fa9d`
Working branch: `codex/atlaspulse-functional-upgrade` (changes are uncommitted; previous functional upgrade commit `564db99`)

## Product audit and fixes

- [x] Audited every route, shared control, data panel, source and responsive width.
- [x] Recorded findings in [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md) and updated [docs/qa/interaction-audit.md](docs/qa/interaction-audit.md) is retained from the earlier pass.
- [x] Fixed NASA APOD media resolution (`url` article page vs `hdurl`, video source, `og:image`) and added image/video/embed/fallback rendering.
- [x] Fixed globe selection: fly to selected place and earthquake, label next to marker, Sydney land polygon, extracted projection helpers.
- [x] Fixed command palette Enter before debounce, recent-search persistence, duplicate saved locations, Assistant 375 px overflow, air-quality timestamps and weather local time.
- [x] Added global offline Demo Mode with labelled demo data on every surface.
- [x] Added AtlasPulse Intelligence (assistant + Daily Briefing) with a provider-independent demo/live boundary.

## Implemented

- [x] Live Open-Meteo weather forecasts, local time and explicit place search.
- [x] Live Frankfurter reference rates, conversion, table and history series.
- [x] Live GDELT Context news search with topic, time, country and domain query filters (fixture used in browser checks due to local DNS failure).
- [x] Live USGS earthquake catalogue with time and magnitude queries, place filtering, sorting, statistics, chart, map layer and globe focus.
- [x] Live NASA APOD lookup by date with resolved media, credit and source link.
- [x] Real provider response validation, abort/timeout handling, bounded retry, provider throttling, bounded in-memory caching and visibly stale fallback.
- [x] Local saved-location search, geocoding, add/edit/select/default/remove, duplicate prevention and browser persistence.
- [x] Personal dashboard widget visibility/order, reset, Daily Briefing and persistence.
- [x] Theme, temperature and distance units, widget status labels, reduced-animation setting, reset confirmation and preference persistence.
- [x] Offline Demo Mode: setting, global banner, demo badges/source labels, demo datasets for weather, currency, news, earthquakes, APOD, places, countries and air; demo explorer and demo air view.
- [x] AtlasPulse Intelligence demo engine with facts, sources, interpretation, follow-ups, disclaimer and Daily Briefing; live server boundary for any OpenAI-compatible model.
- [x] Optional server runtime `server/worker.mjs`: health, countries, air, intelligence and briefing routes, JSON 404/405 handling, SPA fallback; static-host fallback files `public/_redirects`, `public/api-404.json`, `netlify.toml`, `vercel.json`.
- [x] Updated documentation and audit screenshots.

## Verification (2026-12-17)

- [x] TypeScript check (`npm run typecheck`): pass.
- [x] ESLint (`npm run lint`): pass, 0 errors, 0 warnings.
- [x] Unit/component tests (`npm test`): 94 tests in 14 files pass.
- [x] Production build (`npm run build`): pass.
- [x] Playwright suite (`node scripts/verify-ui.mjs`): 161 of 161 checks pass, 0 console errors.
- [x] Worker route/fallback checks by direct local module invocation with a fake `ASSETS` binding.
- [x] 14 audit screenshots captured in `docs/screenshots/audit/`.
- [ ] Real deployment verification on a host (not done; no host configured).

## Credential-dependent and demo-only items

- **Live and working without keys:** Open-Meteo, Frankfurter, GDELT (fixture in local checks), USGS, NASA APOD, OpenStreetMap tiles.
- **Demo-only content:** country profiles, air-quality readings and AI answers without a configured server route/key. They are clearly labelled.
- **Credential-dependent, untested with real credentials:** REST Countries v5, OpenAQ v3, live AI model routes.
- **Hosting:** no account connected, no deployment; fallback config verified only by file inspection and local worker module calls.

## Remaining work before a production release

- [ ] Deploy `server/worker.mjs` or a static fallback to a real host and verify app routes, unknown API JSON 404s and headers there.
- [ ] Configure REST Countries v5 and OpenAQ keys through server secrets; test the `/api/countries` and `/api/air` live paths.
- [ ] Configure a server-side model endpoint and test grounded live answers and Daily Briefing.
- [ ] Review current license, attribution, quota and terms for each provider; Open-Meteo free service is non-commercial only.
- [ ] Run a dedicated accessibility/contrast audit and cross-browser checks.
- [ ] Configure authentication, durable data/cache, account ownership and production monitoring if in scope.
- [ ] Obtain legal review for the AtlasPulse name and any production terms.

No credentials were added to the frontend or repository. No commit, push or deployment was made.
