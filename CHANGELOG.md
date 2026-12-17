# Changelog

## [Unreleased] — 2026-12-17 — Private website links and documentation cleanup

### Changed
- Removed website access links from the README and documentation: no Vercel deployment URLs, localhost URLs, preview links, Live Demo buttons or Run It links remain.
- Updated deployment notes: the Vercel deployment requires authorised Vercel Authentication across all deployment URLs, including production, and the repository stays public as a portfolio showcase without publishing the website URL.
- Cleared the website URL from the GitHub repository About section.

### Verification
- Unauthenticated requests to the production deployment return `302` to the Vercel sign-in flow.
- Documentation link scan found no deployment, preview or localhost URLs in the README, documentation files or `.env.example`.

## [0.3.0] — 2026-12-17 — Functional improvements, live location intelligence and country/air restores

### Added
- Debounced live Open-Meteo place suggestions in the location dialog (300 ms), combobox/listbox keyboard navigation, loading/error/empty states, timezone/country/population details, saved-duplicate markers and manual coordinates.
- Live modeled air quality from Open-Meteo Air Quality (CAMS) on the Air Quality page, global dashboard and personal dashboard, with explicit "Modeled estimate, not a station measurement" labelling and US AQI category helper.
- Country explorer restored on a pinned public REST Countries dataset snapshot (250 profiles, jsDelivr with raw GitHub fallback): search, region filter, comparison table, full profile, flags, attribution.
- Optional server routes for OpenAQ stations (`VITE_AIR_STATIONS_ENDPOINT` + `OPENAQ_API_KEY`) and REST Countries v5 (`VITE_COUNTRIES_ENDPOINT` + `RESTCOUNTRIES_API_KEY`).
- `migrations/0001_init.sql` (D1/SQLite schema including `air_quality_hourly` and country calling codes), `scripts/setup.sh`, `scripts/test-all.sh`, `scripts/capture-qa.mjs`, and 8 live QA screenshots in `docs/screenshots/qa/`.

### Fixed
- Location-input focus loss: the `Dialog` open effect depended on `onClose`, so every parent rerender (dashboard clock, provider updates) restored focus and moved it to the first dialog button. The effect now depends only on `open`, keeps `onClose` in a ref and focuses `[data-autofocus]` first.
- Country profiles now show population, timezones and calling codes (the initial `world-countries` package lacked population/timezones; replaced with the full REST Countries snapshot).

### Changed
- Central saved-location store now persists timezone, country, country code, admin1 and population (version 2) and is shared by every page.
- Worker `/api/air` fetches OpenAQ locations plus latest measurements, normalizes PM2.5/PM10 and calculates haversine distance; worker tests now 12.
- UI copy on landing, about, privacy and sidebar reflects live air/country data and optional credentialed services.
- Dashboard clock now shows Indian Standard Time (`Asia/Kolkata`, 24-hour format) and keeps updating in real time; API timestamps and data logic are unchanged.
- Documentation updated: README, architecture, integrations, environment variables, testing, limitations, database schema, implementation status, and new report `docs/qa/functional-improvements-report.md`.

### Verification
- Typecheck, lint, 98 Vitest tests, 12 worker tests, 24 Python tests, production build and 164/164 Playwright checks pass (0 console errors). Live capture confirmed Hyderabad geocoding/focus, modeled air quality and country explorer with real providers.

## [Unreleased] — 2026-12-17 — Python intelligence service and public deployment audit

### Added
- Python backend `services/intelligence/` (standard library only) for AtlasPulse Intelligence: public fact
  collection (GDELT, USGS, Frankfurter, NASA APOD), grounded prompt building, OpenAI-compatible model
  call, response validation with source-id grounding, `/health`, `/api/intelligence`, `/api/briefing`,
  CORS allow-list and JSON error handling.
- Python `unittest` suite (24 tests) with injected fake transports; no network calls or keys needed.
- Permanent Node worker tests `server/worker.test.mjs` (11 tests) using `node:test`.
- npm scripts `test:python` and `test:server`; setup/run instructions in `services/intelligence/README.md`.
- .gitignore entries for Python bytecode and virtual environments.

### Changed
- `server/worker.mjs` now proxies `/api/intelligence` and `/api/briefing` to the Python service via
  `INTELLIGENCE_SERVICE_URL`; the duplicate JavaScript model call was removed. Model keys and provider
  choice live only in the Python service.
- Environment docs, architecture, deployment, API integration, testing, status and limitation docs now
  describe the TypeScript + Node + Python split and their JSON-over-HTTP communication.
- README now describes the Vercel production deployment and its protection status and links to the new Python service documentation.

### Audit findings
- The Vercel production deployment returned `302` to the Vercel sign-in flow and an unauthenticated
  browser cannot load the app. Vercel Authentication protects all deployment URLs, including
  production; no Vercel credentials exist in the workspace. Documented in `DEPLOYMENT.md`.
- README internal links, anchors and external links were checked; all 12 external documentation links
  returned 200/202, and internal file links exist.
- The earlier audit work (including `vercel.json`) is committed on `origin/main` as `c249592`; this
  pass's Python service, worker proxy and doc updates are uncommitted. The deployment was still
  protected (`302`) after `c249592` reached `origin/main`, so its deployed content was not inspected.

### Verification
- TypeScript tests 94, Node worker tests 11, Python tests 24, typecheck and lint pass.
- Local Python service + worker proxy run verified `/health` 200, CORS 204 and unconfigured 503 JSON.
- No live model was called; the Vercel protection settings were not changed.

## [Unreleased] — 2026-12-17 — Functional audit, Demo Mode and AtlasPulse Intelligence

### Added
- Offline Demo Mode: `Settings → Offline demo mode`, stored preference, global banner, demo badges and
  source labels. Deterministic demo datasets for weather, currency, news, earthquakes, APOD, place
  search, countries and air quality (`src/features/demo/`). Demo country explorer and demo air view.
- AtlasPulse Intelligence assistant and Daily Briefing (`src/features/intelligence/`): provider-independent
  boundary with a deterministic demo engine (no model call) and an optional live server endpoint
  (`VITE_INTELLIGENCE_ENDPOINT`). Facts, sources, interpretation and disclaimer are shown separately.
- Optional server runtime `server/worker.mjs`: `/api/health`, `/api/countries`, `/api/air`,
  `/api/intelligence`, `/api/briefing`, JSON 404/405, SPA fallback and server-only secrets.
- Static hosting fallback files: `public/_redirects`, `public/api-404.json`, `netlify.toml`, `vercel.json`.
- `.env.example` with public and server-only variable names (placeholders only).
- Tests for globe projection, demo datasets, intelligence engine and APOD media resolution.
- Audit documentation `docs/AUDIT_REPORT.md`, updated README, environment, deployment, integration,
  testing, status and limitations documents.
- `scripts/capture-audit.mjs` and 14 audit screenshots in `docs/screenshots/audit/`.

### Changed
- NASA APOD provider resolves real media from the WordPress feed (`hdurl`, video source, `og:image`)
  instead of treating `url` as an image; space page renders image, video, embed or a labelled fallback.
- Globe flies to a selected place or earthquake, places the label beside the marker, uses a corrected
  Australia/Sydney polygon and exposes testable projection helpers.
- Weather page shows local time for the selected place; air-quality timestamps are parsed correctly.
- Documentation now distinguishes implemented, tested, demo-only and credential-dependent functionality.

### Fixed
- Command palette Enter before the search debounce now opens the top match.
- Recent-search history persists synchronously and survives closing the palette.
- Saved-location duplicate prevention with a clear message.
- Assistant page horizontal overflow at 375 px.
- Browser suite fixtures for GDELT, NASA APOD, media and map timing; no console errors remain in the suite.

### Verification
- Typecheck pass; ESLint 0 errors / 0 warnings; 94 tests in 14 files pass; production build pass.
- Browser suite: 161 of 161 checks pass, 0 console errors.
- Worker module checked locally with a fake static-assets binding; no real host deployment was verified.
- See [TESTING.md](TESTING.md) and [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md) for limits.

## [Unreleased] — 2026-12-14 — Functional data integration and audit

### Added
- Live Open-Meteo weather and place lookup, Frankfurter rates/conversion/history, GDELT Context
  news search, USGS earthquakes and map layer, and NASA APOD lookup.
- Shared provider validation, bounded memory caching, timeout/cancellation, retry, request spacing,
  source/freshness labels and visible stale fallback.
- Product audit, current interaction inventory, and provider/environment/known-limitations notes.
- Distance-unit, widget-status and reduced-animation preferences now affect the application.

### Changed
- Dashboards use connected provider data and expose per-source states; unavailable credentialed
  providers remain explicitly unconfigured.

### Fixed
- Strict currency amount parsing, news result count formatting, destructive-reset confirmation,
  global-search focus containment, and previously ineffective settings.
- Weather condition labels rendering as empty metrics and NASA's HTML-wrapped credits displaying as raw markup.

### Verification
- See [TESTING.md](TESTING.md) for the branch checks and limits. Live public-provider checks
  demonstrate availability at probe time only; they do not guarantee future uptime or commercial rights.

## [0.3.0] — 2026-12-13 — Usability and visual pass (still Phase 1)

### Added
- Shared location system: `useSavedLocations` with a versioned payload, selection, default place,
  edit and migration from the v1 array.
- `LocationDialog` (add and edit) with inline validation, optional coordinates and explanatory copy.
- `LocationToolbar` and location summary, reused by the explorers.
- Working landing mobile menu.
- Reset controls for the dashboard layout, earthquake filters and country filters.
- Interaction audit: `docs/qa/interaction-audit.md`.

### Changed
- Air-quality page rebuilt: header actions, location toolbar, station overview, PM2.5 and PM10 panels,
  last-measurement strip, nearby-station table, history frames, and a five-card sidebar.
- Weather and map use the shared location flow; the duplicate coordinate form is gone.
- Saved locations page is a management surface: use, default, edit, remove, remove all, filter.
- News and countries describe unavailable filters instead of showing disabled inputs.
- Profile shows Phase 2 badges instead of dead buttons.
- Dark map tiles are brighter and easier to read.
- Screenshots are viewport captures, which removes the sticky-header artefact.

### Fixed
- Switch knob rendered outside its track.
- Location select reset to the first place on every visit; selection is now stored.
- Dashboard and widget cards could stretch to the height of the sidebar.
- Widget span classes on the personal dashboard sat on the wrong element.
- Invalid coordinates could be entered from the weather page.

### Verified
- Typecheck, lint, 48 unit tests, production build and 120 browser checks pass.
- 30 screenshots captured with no console or page errors.

## [0.2.0] — 2026-12-13 — Phase 1: design system and frontend foundation

### Added
- Vite 8, React 19, TypeScript 6 and Tailwind 4 project with strict settings.
- Design tokens for both themes; bundled Inter and JetBrains Mono; SVG logo.
- App shell: sidebar, header, mobile drawer, footer, skip link, command palette.
- UI library: button, card, badge, field, switch, tabs, dialog, table, chart frame, provenance, states.
- 18 routes, legal pages, `/dev/states` and a 404, all code-split.
- Local saved places, preferences, dashboard layout and recent searches.
- Vitest suite, ESLint flat config, Playwright checks and a screenshot script.

## [0.1.0] — 2026-12-13 — Phase 0: research and architecture

### Added
- Documentation set: README, ARCHITECTURE, API_INTEGRATIONS, DATABASE_SCHEMA, SECURITY, TESTING,
  DEPLOYMENT, ENVIRONMENT_VARIABLES, IMPLEMENTATION_STATUS, CHANGELOG.
- Architecture decision records: one Worker, D1, auth model, D1 cache, OSM tiles, country snapshot.

### Verified (live calls, 2026-12-13)
- Open-Meteo forecast: 200.
- Frankfurter v2 rates, single rate, currency list; v1 history: 200.
- USGS earthquake query: 200.
- NASA APOD via `science.nasa.gov/wp-json/wp/v2/apod-basic`: 200.
- GDELT Context 2.0: 200. GDELT ArtList: 429 on four attempts.
- Nominatim: 403 without `Referer`, 200 with `User-Agent` and `Referer`.

### Findings that change the plan
- REST Countries v3.1 is deprecated and returns an error. v5 requires a key with a 1,000 request/month
  free quota.
- `api.nasa.gov/planetary/apod` returned 503; the WordPress APOD feed works and needs no key.
- `atlaspulse.app` is registered by a third party. `atlaspulse.com` is registered and used by an
  investment research business.
- Freebuff Sites has no cron trigger; refresh must be lazy with `ctx.waitUntil`.

### Security
- Threat model, header policy, rate-limit buckets and AI grounding rules documented.

### Decisions
- Auth: Sign in with Freebuff now; password auth stays behind the session interface.
- Name: AtlasPulse, no domain purchase, configurable origin.
