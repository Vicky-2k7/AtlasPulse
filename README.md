# AtlasPulse

A global intelligence dashboard that combines verified public data from trusted providers in one interface.

> **Status: Phase 1 complete and awaiting approval. Phase 2 (backend, accounts, database) has not started.**
> The frontend runs with no live provider data. Every data panel says so, and no sample values are shown.
> See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) and the [Phase 1 report](docs/PHASE_1_REPORT.md).

## What works now

- All 18 routes with page-specific layouts, plus legal pages, a state gallery and a 404.
- Dark and light themes, responsive from 375 px to wide desktop, keyboard navigation.
- Global search over pages and saved places (⌘K, Ctrl+K or `/`).
- Location management: add, edit, select, set default, delete, remove all. Saved in this browser and shared by the dashboard, weather, air-quality and map pages.
- Personal dashboard: hide, show, reorder and reset widgets.
- Map with real OpenStreetMap tiles and markers for your saved places.
- Honest states everywhere: loading, ready, empty, error and not connected. No invented numbers.

## Run it

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck  # tsc -b
npm run lint       # eslint .
npm run test       # vitest run
npm run build      # production build in dist/
npm run preview    # serve dist/
```

Browser checks need the dev server on `127.0.0.1:5173`:

```bash
node scripts/verify-ui.mjs   # 120 interaction, route and responsive checks
node scripts/capture.mjs     # screenshots into docs/screenshots/
```

Set `BASE_URL` to test another origin.

## Screenshots

- [Landing](docs/screenshots/01-landing.png) · [Dashboard](docs/screenshots/02-dashboard.png) · [Personal dashboard](docs/screenshots/03-my-dashboard.png)
- [Air quality with a location](docs/screenshots/10-air.png) · [Air quality empty](docs/screenshots/28-air-empty.png) · [Add location dialog](docs/screenshots/26-location-dialog.png)
- [Saved locations](docs/screenshots/27-saved-management.png) · [World map](docs/screenshots/08-map.png)
- [Mobile air quality](docs/screenshots/29-mobile-air.png) · [Mobile menu](docs/screenshots/23-mobile-menu.png) · [Light theme](docs/screenshots/21-dashboard-light.png)

All 30 are in [docs/screenshots](docs/screenshots).

## Stack

React 19 · TypeScript 6 (strict) · Vite 8 · Tailwind CSS 4 · React Router 7 · Lucide · Leaflet 1.9 with OpenStreetMap tiles · Inter and JetBrains Mono (bundled).

No backend, database, authentication or provider calls exist in this phase.

## Structure

```
src/
  components/    ui primitives, layout shell, map, brand, dashboard widget
  features/      locations, saved places, search, preferences, dashboard layout
  pages/         18 routes + legal pages, 404, state gallery
  lib/           formatting, storage, env, class names
  theme/         theme provider
scripts/         Playwright UX checks and screenshot capture
docs/            screenshots, QA records, Phase 1 report
```

## Documents

- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and decisions
- [API_INTEGRATIONS.md](API_INTEGRATIONS.md) — every provider, live test result, limits
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) — planned tables, indexes, retention
- [SECURITY.md](SECURITY.md) — threat model and controls
- [TESTING.md](TESTING.md) — test levels, commands and current results
- [DEPLOYMENT.md](DEPLOYMENT.md) — environments, secrets, domain
- [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) — every variable
- [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) — phase checklist
- [CHANGELOG.md](CHANGELOG.md) — changes
- [docs/qa/interaction-audit.md](docs/qa/interaction-audit.md) — every interactive element and its status

## Known limitations

- No accounts, server storage or sync. Locations, theme and layout live in this browser.
- No provider data. Weather, news, rates, quakes, air quality, countries and space show named not-connected states.
- City names are stored as text and are not geocoded. Coordinates are entered by hand.
- The AI page cannot answer because no model is configured.
- The name is not cleared for trademark use, and `atlaspulse.app` belongs to a third party.
