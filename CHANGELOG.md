# Changelog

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
- Country search, OpenAQ measurements and assistant responses are labelled unavailable until a secure
  server integration and required credentials are configured.

### Fixed
- Strict currency amount parsing, news result count formatting, destructive-reset confirmation,
  global-search focus containment, and previously ineffective settings.
- Weather condition labels rendering as empty metrics and NASA's HTML-wrapped credits displaying as raw markup.

### Verification
- See [TESTING.md](TESTING.md) for the final branch checks and limits. Live public-provider checks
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
