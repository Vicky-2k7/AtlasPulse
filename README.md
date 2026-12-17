# AtlasPulse

AtlasPulse is a global intelligence and discovery web app. Public sources power the weather, place lookup, exchange-rate, news, earthquake and astronomy views. Each provider result is validated, cached in memory for a bounded time, attributed, and marked stale if an expired response is shown after a source failure.

**Current stage:** functional frontend prototype with live public data, an offline Demo Mode and a demo AtlasPulse Intelligence assistant. There is no account service, database or durable server cache. Country profiles (REST Countries v5), air-quality measurements (OpenAQ v3) and live AI answers need server-side credentials and remain unavailable until those are configured.

## What is implemented

- 20 routed destinations: landing page, dashboard, personal dashboard, news, weather, currency, earthquakes, world map, countries, air quality, space, AtlasPulse Intelligence, profile, saved locations, settings, about, privacy, terms, state gallery and not-found page.
- Open-Meteo weather forecasts and explicit place search; Celsius/Fahrenheit preference.
- Frankfurter daily reference rates, conversion, major-pair table and a 30-day series.
- GDELT Context news search with topic, time-window, country and domain filters.
- USGS earthquake filters, sorting, statistics, charts, a map layer and globe selection.
- NASA APOD date lookup with resolved image/video/embed media, credit and the official entry link.
- Interactive Earth globe with zoom, rotation, fly-to place and fly-to earthquake behaviour.
- OpenStreetMap map tiles, attribution, saved-place markers and an earthquake layer.
- Local saved-place management, duplicate prevention, dashboard layout, theme, units and search history.
- **Offline Demo Mode** (`Settings → Offline demo mode`): a global switch that replaces every provider adapter with deterministic sample data. A banner, badges and source labels mark demo data on every surface. It makes no external data requests.
- **AtlasPulse Intelligence**: a provider-independent assistant and a Daily Briefing on the personal dashboard. Without a configured server endpoint it answers in Demo Mode from the built-in dataset, clearly labelled, and calls no AI model. A server endpoint (`VITE_INTELLIGENCE_ENDPOINT`) enables the live path.
- Loading, empty, error, retry, source and freshness states; no fabricated live values.
- Responsive layouts, keyboard navigation, focus containment and a reduced-motion preference.

## Run it

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck  # tsc -b
npm run lint       # eslint .
npm test           # vitest run
npm run build      # production build in dist/
```

With the Vite server running at `127.0.0.1:5173`, run the browser interaction suite:

```bash
node scripts/verify-ui.mjs
```

Set `BASE_URL` to test another origin. The suite uses provider fixtures for deterministic interactions; separate live provider probes are recorded in [API_INTEGRATIONS.md](API_INTEGRATIONS.md). To capture the audit screenshot set in Demo Mode:

```bash
node scripts/capture-audit.mjs   # writes docs/screenshots/audit/
```

## Architecture and data

The project uses React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 7 and Leaflet. Provider clients live in `src/features/data/`; in live mode the UI calls public APIs directly from the browser. The provider cache is bounded to 100 in-memory entries and is cleared on a full application restart. It is not a durable cache.

Public browser settings are limited to `VITE_TILE_URL`, `VITE_TILE_ATTRIBUTION` and `VITE_INTELLIGENCE_ENDPOINT`. Never put provider credentials in a `VITE_` variable. Server-only secrets are read by the optional runtime in `server/worker.mjs`. See [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md).

## Hosting

No hosting account is connected in this repository and no deployment has been made. The intended runtime is a Cloudflare Worker style environment (Freebuff Sites, see [ARCHITECTURE.md](ARCHITECTURE.md)); `server/worker.mjs` serves the built SPA and optional `/api/*` routes. Static-hosting alternatives are included: `public/_redirects` (copied to `dist/_redirects`) for Netlify or Cloudflare Pages, `netlify.toml` for Netlify and `vercel.json` for Vercel. All fallbacks serve `index.html` for app routes, keep `/api/*` out of the SPA, and return a JSON 404 for unknown API routes. The worker logic was checked locally with a fake static-assets binding; none of the configurations was tested on a real host. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Documents

- [Audit report](docs/AUDIT_REPORT.md)
- [Product audit and implementation plan](docs/qa/product-audit.md)
- [Interaction audit](docs/qa/interaction-audit.md)
- [Implementation status](IMPLEMENTATION_STATUS.md)
- [Changelog](CHANGELOG.md)
- [Testing evidence and limitations](TESTING.md)
- [API integrations, provider behavior and terms](API_INTEGRATIONS.md)
- [Environment variables and server secrets](ENVIRONMENT_VARIABLES.md)
- [Deployment and SPA fallback](DEPLOYMENT.md)
- [Known limitations](KNOWN_LIMITATIONS.md)
- [Architecture](ARCHITECTURE.md)
- [Security notes](SECURITY.md)
- [Screenshots](docs/screenshots/audit/)

## Known limitations

- Country search, OpenAQ air measurements and live AI answers need server-side credentials; they are not connected in live mode. Demo Mode shows labelled sample content for country and air views instead.
- Public provider calls run in the browser in live mode. There is no server-side proxy, account service, database, durable cache or cross-device sync.
- Open-Meteo's free tier is non-commercial. Commercial usage, attribution and every provider's current terms need review before release.
- Saved places are geocoded only when the user explicitly searches; no automatic or background location tracking occurs.
- Provider availability, public quotas and licensing can change; inspect the current provider terms before deployment.
- `api.gdeltproject.org` did not resolve on the audit machine; browser checks use a GDELT fixture. The live path is implemented and was probed in earlier checks.
- The product name and domain have not been cleared for trademark use.

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for the release checklist and provider-specific setup requirements.
