# Implementation Status

Updated: 2026-12-13

Legend: `[ ]` not started · `[~]` in progress · `[x]` done and verified · `[!]` blocked

## Phase 0 — Research and architecture

- [x] Inspect the machine: Node 25.8.0, npm 11.11.0, Bun 1.4.2, Windows 11, Git Bash
- [x] Inspect Freebuff capabilities: Sites runtime, D1, R2, `@freebuff/auth`, secrets, deploy model, no cron
- [x] Verify each provider with live HTTP calls (see API_INTEGRATIONS.md)
- [x] Check domain availability (`atlaspulse.app` is registered — verified)
- [x] Trademark conflict check (limited; "Atlas Pulse" exists in investment research)
- [x] Product architecture, stack, API matrix, schema, security architecture, roadmap, risks, cost split
- [x] Documentation set created
- [x] Decisions confirmed by the user (2026-12-13)

## Phase 1 — Design system and frontend foundation

### Foundation

- [x] Vite 8 + React 19 + TypeScript 6 + Tailwind 4 project, strict type checking
- [x] Design tokens: colour, type scale, spacing, radius, elevation, motion; dark and light themes
- [x] Logo and identity: SVG mark, React component, favicon
- [x] App shell: sidebar, header, mobile drawer, footer, skip link
- [x] Command palette: ⌘K / Ctrl+K / `/`, keyboard navigation, recent searches, saved places
- [x] Reusable components: button, card, badge, field, input, select, textarea, switch, tabs, dialog, table, chart frame, provenance, page header
- [x] Five data states on every panel: loading, ready, empty, error, not connected
- [x] All 18 routes with page-specific layouts, plus legal pages, `/dev/states` and a 404
- [x] Responsive behaviour at 375, 768, 1024 and 1440 px; no horizontal scrolling
- [x] Route-level code splitting (Leaflet stays out of the main bundle)
- [x] Accessibility pass: labels, focus states, ARIA on dialog, menu, switch and live regions
- [x] No fabricated data anywhere; every panel names its provider and freshness

### Location management (usability pass)

- [x] Shared location store in `src/features/saved/useSavedLocations.ts` with a versioned payload
- [x] Add, edit, select, set default, delete, remove all
- [x] Add/edit dialog with display name, optional place text, optional coordinate pair, note
- [x] Validation with inline, announced errors; coordinates optional but always a pair
- [x] Reusable `LocationToolbar`, `LocationDialog` and `Summary` components
- [x] Used by dashboard, personal dashboard, weather, air quality, map, saved locations, profile and search
- [x] Persistence across refresh, navigation and browser restart (localStorage)
- [x] Migration from the earlier array payload (verified in unit tests and in the screenshot seed)
- [x] Storage isolated behind one module so Phase 2 can swap it for server persistence
- [x] Location actions work with no provider key; missing keys never disable saving

### Interaction audit

- [x] Every interactive element on all routes inspected
- [x] Dead or disabled controls replaced by labelled unavailable states or removed
- [x] Checklist recorded in [docs/qa/interaction-audit.md](docs/qa/interaction-audit.md)

### Air-quality page

- [x] Rebuilt layout: header actions, location toolbar, station overview, PM2.5 and PM10 panels, last measurement, nearby stations, history frames
- [x] Sidebar: data chain, interpretation, freshness, coverage, provider
- [x] Empty state without a location, and a separate state for a location without coordinates
- [x] OpenAQ missing-key state explained; no disabled station search field

### Verification

- [x] `tsc -b` passes
- [x] `eslint .` passes with zero warnings
- [x] Vitest: 48 tests pass (5 files)
- [x] Production build passes; main chunk ~353 kB, map chunk ~156 kB
- [x] Playwright UX suite: 120 checks pass, 0 console errors
- [x] Screenshots: 30 files in `docs/screenshots/`
- [x] No phase-2 APIs, database, auth or provider calls
- [ ] **Phase 1 approval — waiting for the user**

## Phase 2 — Backend and database

- [ ] Worker skeleton (Hono), error envelope, logging
- [ ] Migrations 0001+, local D1 verification
- [ ] Auth integration and `getUser`
- [ ] Ownership tests with two accounts
- [ ] `/api/health`
- [ ] Approval

Phase 2 has not started.

## Phase 3 — Provider integrations

- [ ] Open-Meteo (weather, air)
- [ ] Frankfurter (rates, convert, history)
- [ ] USGS (quakes, filters, map data)
- [ ] GDELT (Context, ArtList with throttle)
- [ ] REST Countries (v5 key, daily snapshot)
- [ ] NASA APOD (WordPress feed)
- [ ] OpenAQ (stations, PM2.5/PM10)
- [ ] Nominatim (limiter, cache) and OSM tiles
- [ ] Report per provider

## Phase 4 — AI

- [ ] Provider adapter (Freebuff, Gemini, OpenAI)
- [ ] Grounded prompts and JSON validation
- [ ] Usage limits and monitoring
- [ ] Summaries, comparisons, briefings, Q&A
- [ ] Approval

## Phase 5 — Dashboard and personalisation

- [ ] Widget grid with cached data
- [ ] Layout customise (show, hide, reorder), persisted
- [ ] Saved locations with weather
- [ ] Saved articles, search history
- [ ] Preferences applied everywhere
- [ ] Approval

## Phase 6 — Security and testing

- [ ] Security checklist from SECURITY.md
- [ ] Unit, provider, API, component, e2e tests
- [ ] Typecheck, lint, build
- [ ] Mobile layouts
- [ ] Failure and rate-limit behaviour

## Phase 7 — Deployment

- [ ] Preview deploy, checks
- [ ] Production deploy, checks
- [ ] Custom domain (only after availability and ownership are verified)

## Decisions confirmed

1. **Authentication:** Sign in with Freebuff now. Password auth stays behind the same session interface for later. (ADR-003 option C, shipped as A.)
2. **Name and domain:** Build as AtlasPulse. No domain purchase. Origin stays configurable. `atlaspulse.app` is not usable.
3. **Provider keys:** the user will provide REST Countries and OpenAQ keys at Phase 3. NASA key and AI keys are optional.

## Open items

1. Brand clearance for the name is still a legal question. A trademark attorney must check it before a domain purchase.
2. Open-Meteo free tier is non-commercial only. Commercial launch needs a paid plan.
3. Phase 1 is complete and awaiting approval. Phase 2 must not start before that approval.
