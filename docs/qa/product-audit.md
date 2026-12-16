# AtlasPulse product audit

**Audit date:** 2026-12-14  
**Baseline:** `bbba40140e0c26c9147af4ec728e67d99e85fa9d`  
**Scope:** all application routes, shared shell, major controls, data panels, provider notes, existing tests and responsive checks.

Severity: **P1** = core product capability is advertised but not implemented; **P2** = interaction or accessibility defect; **P3** = documentation, operational or polish gap.

## Page-by-page findings

| Route | Current behavior | Severity and proposed fix |
| --- | --- | --- |
| `/` Landing | Anchor links, dashboard links, theme and mobile menu work. Provider list accurately says “Not connected.” | P3: keep source claims synchronized with actual integration status. |
| `/dashboard` Global dashboard | Saved-place controls work. Weather, quake, FX and air panels are unconnected; metrics and charts have no live data. | P1: populate summaries from real responses with per-panel freshness and failure states. |
| `/my-dashboard` Personal dashboard | Widget order, visibility and reset persist locally. Widget data is still unconnected. | P1: connect visible widgets to real sources while retaining local layout controls. |
| `/news` | Query, topic tabs and time window update local UI state but never search GDELT. | P1: wire query and filters to GDELT; handle throttling, no results and provider errors. |
| `/weather` | Location selection, add/edit and unit preference work. No Open-Meteo request is made. | P1: fetch current/hourly/daily conditions for coordinates and convert units from real values. |
| `/currency` | Pair selection, swap and submit work, but submit only validates; no rate or conversion is produced. `12abc` is accepted as 12 due to `parseFloat`. | P1/P2: use Frankfurter reference rates and reject malformed numeric input. |
| `/earthquakes` | Time, magnitude and place controls change local state; the table is hardcoded to zero rows and the chart is disconnected. | P1: query USGS with selected filters, then filter/sort actual results and render data in the table, chart and map. |
| `/map` | OpenStreetMap tiles, zoom and saved-coordinate markers work. No event overlay or place-name geocoding exists. | P1: add meaningful place search and real event layers while following OSM attribution and usage policy. |
| `/countries` | Search and region filters operate over an empty snapshot, so they cannot return a country. | P1: replace deprecated v3/snapshot placeholder with REST Countries v5; keep the key server-side. |
| `/air` | Saved-location workflow works; OpenAQ data is unavailable and station search was removed. | P1: add a server-side OpenAQ integration and honest key/coverage states. |
| `/space` | Date selection changes the displayed date only; APOD media and text never load. | P1: request NASA's APOD WordPress feed for the selected date and show its credit and permalink. |
| `/assistant` | Suggestions fill the composer; send returns fixed “not configured” copy rather than calling a model. | P1: add a grounded server-side model adapter when configured; otherwise show setup state without implying a response. |
| `/profile` | Shows a local-session placeholder; authentication/account actions are absent. | P2: connect the planned account service or clearly label local-only behavior and remove account-like claims. |
| `/saved` | Add/edit/select/default/remove/filter/clear work in localStorage and survive reload. Place text is not geocoded; there is no server sync. | P2: retain local persistence, add real place search and document no-account/no-sync scope. |
| `/settings` | Theme, units and preferences persist. “Reset all local data” immediately deletes saved state without confirmation. | P2: confirm destructive reset and provide a completion state. |
| `/about` | Provider register is static; it does not report live health or per-provider configuration. | P2: show actual connected, unconfigured, stale or failed status and verified attribution/terms. |
| `/privacy` | Describes Phase 1 browser-only storage and map requests. | P3: update as server/provider calls are introduced. |
| `/terms` | Explicit pre-launch draft requiring legal review. | P3: retain the draft warning and verify provider terms/licensing before launch. |
| `/dev/states` | Tabs work, but the displayed Retry button calls a no-op. | P2: make it a labelled static specimen or wire a real retry action. |
| `/*` Not found | Route and navigation links work. | No functional defect found. |

## Shared controls and system findings

- Shell inventory: sidebar and mobile navigation, footer links, skip link, theme toggle, global command search, profile link, location dialog, dashboard personalization, settings, legal anchors, map zoom/attribution and provider links.
- The global command search searches local routes and saved places only; it clearly says external-source search is unavailable. Search focus can tab out of the modal overlay.
- Location dialog validates labels and coordinate pairs. Saved locations, theme, units, layout and recent-search data are local to this browser; there is no account sync.
- The app source contains no provider `fetch` calls. Loading/error/retry/cache/freshness primitives exist but are not connected to real requests. No fabricated live measurements were found.
- Charts and data tables are state frames/placeholders until data arrives. The map does show real OSM tiles and user-saved coordinate markers.
- The dark visual system is consistent and restrained. The dashboard is dominated by empty planned-data panels. Route-level splitting is present: the current main JS asset is about 353 KB and the Leaflet map chunk is about 156 KB. Other runtime dependencies are modest.
- The accessible dialog primitive has focus handling; the command palette does not contain keyboard focus. A contrast audit with a dedicated tool has not been run.

## Provider checks (2026-12-14)

| Provider | Live result and response shape | Requirement or limitation |
| --- | --- | --- |
| Open-Meteo | HTTP 200; current-weather JSON with units and values. | Existing integration notes say free use is non-commercial, CC-BY 4.0 attribution required, 10,000 requests/day free limit. |
| Frankfurter | HTTP 200; v2 rates are `{date,base,quote,rate}`. `quotes=EUR` works; `symbols=EUR` on v2 returns 422. | Daily reference rates, not market prices. No limit is stated in the current notes; use polite caching. |
| USGS | HTTP 200; GeoJSON `FeatureCollection`, metadata and features. | Public source; current notes advise modest requests, max 500, five-minute cache. |
| GDELT Context 2.0 | HTTP 200; articles include URL, title, seen date, domain, language, sentence/context. | Current notes prescribe at most one request per five seconds; a recent ArtList probe was rate limited. |
| NASA APOD WordPress feed | HTTP 200 for latest and historical date; JSON array/object with title, explanation, credit, copyright, media URL and permalink. | No key for this feed; credit the author and link the official APOD. Do not assume every image is public domain. |
| REST Countries | v3.1 redirects to a deprecation payload; v5 returns HTTP 401 without a key. | v5 key required. Numeric quota and reuse terms were not verified; check current official terms before release. |
| OpenAQ v3 | HTTP 401 without key. | API key required. Numeric quota was not verified; coverage/freshness varies. |
| Nominatim | HTTP 200 for a single place query when User-Agent and Referer are supplied. | Existing notes require a shared 1 request/second limit, caching and attribution; no per-keystroke autocomplete. |

The provider limit/license notes in [API_INTEGRATIONS.md](../../API_INTEGRATIONS.md) were recorded on 2026-12-13. Commercial-use terms for every source have not been independently cleared; Open-Meteo's free tier is explicitly non-commercial.

## Verification evidence

- `npm test`: 48 tests passed across 5 files.
- `node scripts/verify-ui.mjs`: 120 checks passed, no reported page/console errors. The script suppresses tile-related console errors.
- Responsive overflow sweep: 16 primary shell routes at 375, 768, 1024 and 1440 px. The legal, developer gallery and not-found routes are not included at all four widths.
- Additional browser checks: malformed amount `12abc` is accepted; local-data reset has no confirmation and clears immediately; command-palette focus leaves its modal on Tab.
- `npm run typecheck`, `npm run lint` and `npm run build` were not rerun during this audit; they are required after implementation.
- API failure, stale-cache and credentialed-provider success states are not testable in the current frontend because provider requests are not wired. REST Countries/OpenAQ success checks require credentials.

## Proposed implementation stages

1. **API foundation:** preserve the baseline commit on a dedicated branch; add validated provider clients, timeout/error contracts, bounded retry/backoff and cache/freshness metadata. Keep secrets on the server.
2. **Public providers and pages:** connect Open-Meteo, Frankfurter, USGS, GDELT and NASA; make search/filters affect actual data; wire dashboard widgets, tables, charts and map events.
3. **Credentialed sources and place search:** prepare REST Countries v5, OpenAQ and the assistant behind server secrets; add geocoding subject to provider limits. Keep setup states until secrets are supplied.
4. **Interaction/accessibility and visual pass:** repair validation/reset/focus/retry defects; refine all pages at target breakpoints without inventing data.
5. **Documentation and acceptance:** update project docs; run typecheck, lint, tests, build and targeted API/route success/failure checks; list remaining credential/service setup.

## Implementation disposition

The baseline findings above describe the project before the upgrade. The current branch addresses the public-provider and interaction defects below. Provider credentials and a server runtime are not present, so the three credentialed services remain explicitly unavailable.

| Route | Current disposition | Remaining limitation |
| --- | --- | --- |
| `/` Landing | Theme, navigation, source anchors, dashboard CTA and mobile menu work. Provider descriptions distinguish connected and unconfigured data. | External provider availability is independent of the page. |
| `/dashboard` Global dashboard | Real USGS events, Frankfurter rate, NASA APOD and GDELT feed are wired; weather requests use a saved coordinate; air quality, countries and assistant show setup states. Source health, freshness, loading, errors and retry are shown per panel. | Weather needs a saved coordinate. Three integrations need backend credentials/services. |
| `/my-dashboard` Personal dashboard | Live provider-backed widgets with local persisted order, visibility and reset controls. | Layout persists only in this browser. |
| `/news` | GDELT Context query with phrase, topic, country, domain and time filters; source links, empty/error/stale states and request spacing. | Search is constrained by the provider's query language and per-tab throttling. |
| `/weather` | Open-Meteo current, hourly and daily data; saved-place coordinate lookup, readable conditions, temperature conversion, charts and attribution. | Open-Meteo's free tier is non-commercial. The user must add a coordinate-bearing place. |
| `/currency` | Frankfurter v2 blended reference rates, conversion, major-pair table, dated history series and contributor disclosure. Numeric input is validated. | Daily reference rates are not market/tick prices; upstream contributor terms may differ. |
| `/earthquakes` | USGS event query by window/magnitude; place filter and sort operate on returned rows; statistics, magnitude chart and event links use normalized GeoJSON. | Each request is capped at 500 records. |
| `/map` | OpenStreetMap tiles with attribution, saved-coordinate markers and a real USGS earthquake layer. Shared place dialog performs explicit Open-Meteo geocoding. | Public tile service has no SLA; optional production tile provider is not configured. |
| `/countries` | Clearly explains the REST Countries v5 server-key requirement and does not offer a dead search or fabricated snapshot. | Dataset search/profiles require secure server route, key, and current quota/terms review. |
| `/air` | Keeps saved-place management functional and explains that OpenAQ data is unavailable without its server key; no station-search dead control or readings are shown. | Measurements require a server proxy/key; coverage and freshness must be assessed per station. |
| `/space` | NASA APOD WordPress feed by date, supplied credit/copyright, source/permalink, retry and no-result state. HTML credit fields are normalized before display. | Media rights vary by entry; media remains hosted by NASA/its credited source. |
| `/assistant` | Composer, suggestions and session-local transcript work; responses explicitly state that no model call occurred. | Real grounded answers require a server-side model, retrieval, key and usage controls. |
| `/profile` | Describes a local-only session and links to settings, saved locations and privacy information. | No account, sign-in, export or sync backend exists. |
| `/saved` | Add/edit/delete/select/default/filter/clear, Open-Meteo place search and local persistence work; coordinates are validated. | Data does not sync between browsers/devices. |
| `/settings` | Theme, units, reduced motion, compact tables, status labels and confirmed local-data reset persist as preferences. | Preferences remain browser-local. |
| `/about` | Provider directory distinguishes current public integrations from unconfigured services and links to source references. | It is not a live service-level monitor. |
| `/privacy` | Describes browser-local state and direct browser requests to the listed providers. | Revisit if a server, authentication, telemetry or durable storage is added. |
| `/terms` | Retains a clearly marked pre-launch legal draft and provider terms caveats. | Legal review and rights clearance remain required for release. |
| `/dev/states` | Component/state gallery; specimen controls are labelled as examples rather than product actions. | Not a production route. |
| `/*` Not found | Shows a clear 404 with working dashboard/map navigation. | None found. |

### Shared behavior disposition

- Header and mobile navigation, skip link, breadcrumb/footer/legal links, profile navigation and command palette are functional and keyboard operable. The command palette searches local pages and saved locations; it does not claim to search news or external datasets.
- Location, currency, news and settings inputs validate and report actionable errors. Filters either submit provider parameters or change the rendered results. Clear/reset actions restore their related values.
- Data modules validate response shapes, enforce an eight-second timeout, abort cancelled requests, retry retryable failures once, cache within a bounded in-memory store, and label stale cached fallback. Provider failures stay within their own panel.
- Live browser probes on 2026-12-14 returned HTTP 200 for Open-Meteo forecast/geocoding, Frankfurter v2, USGS GeoJSON, GDELT Context and NASA APOD. REST Countries v5 and OpenAQ returned HTTP 401 without credentials; this confirms setup requirements, not credentialed success.
- A visual review of the dashboard in the desktop preview showed the refined dark layout, connected data summaries, panel hierarchy and explicit setup labels. Automated layout checks cover 375, 768, 1024 and 1440 CSS pixels across all audited routes. Dedicated contrast, screen-reader and cross-engine audits remain outstanding.

The executable interaction results and limitations are kept in [TESTING.md](../../TESTING.md) and [docs/qa/interaction-audit.md](interaction-audit.md); they are updated from the final verification run rather than inferred from control appearance.

