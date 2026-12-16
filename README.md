# AtlasPulse

AtlasPulse is a global intelligence and discovery prototype. Five public sources power the weather, place lookup, exchange-rate, news, earthquake and astronomy views. Each provider result is validated, cached in memory for a bounded time, attributed, and marked stale if an expired response is shown after a source failure.

**Current stage:** frontend product prototype with live public data. There is no API server, database, sign-in or persistent provider cache. REST Countries v5, OpenAQ and the AI assistant remain unavailable until secure server routes and credentials are configured.

## What is implemented

- 20 routed destinations, including the landing page, dashboard and personal dashboard, legal pages, state gallery and not-found page.
- Open-Meteo weather forecasts and explicit place search; Celsius/Fahrenheit preference.
- Frankfurter daily reference rates, conversion, major-pair table and a 30-day series.
- GDELT Context news search with topic, time-window, country and domain filters.
- USGS earthquake filters, sorting, statistics, charts and a map layer.
- NASA APOD date lookup with credited media and the official entry link.
- OpenStreetMap map tiles, attribution and saved-place markers.
- Local saved-place management, dashboard layout, theme, units and search history.
- Loading, empty, error, retry, source and freshness states; no fabricated live values.
- Responsive layouts, keyboard navigation and a reduced-animation preference.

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

Set `BASE_URL` to test another origin. The suite uses provider fixtures for deterministic interactions; separate HTTP probes are recorded in [API_INTEGRATIONS.md](API_INTEGRATIONS.md).

## Architecture and data

The project uses React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 7 and Leaflet. Provider clients live in `src/features/data/`; the UI calls public APIs directly from the browser. The provider cache is bounded to 100 in-memory entries and is cleared on a full application restart. It is not a durable cache.

The map tile service is configurable with the public `VITE_TILE_URL` and `VITE_TILE_ATTRIBUTION` variables. These settings are documented in [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md). Never put provider credentials in a `VITE_` variable.

## Documents

- [Product audit and implementation plan](docs/qa/product-audit.md)
- [Interaction audit](docs/qa/interaction-audit.md)
- [Implementation status](IMPLEMENTATION_STATUS.md)
- [Changelog](CHANGELOG.md)
- [Testing evidence and limitations](TESTING.md)
- [API integrations, provider behavior and terms](API_INTEGRATIONS.md)
- [Environment variables and future server secrets](ENVIRONMENT_VARIABLES.md)
- [Known limitations](KNOWN_LIMITATIONS.md)
- [Architecture](ARCHITECTURE.md)
- [Security notes](SECURITY.md)

## Known limitations

- Country search, OpenAQ air measurements and AI answers are not connected. Their pages explain the missing secure server integration and credentials.
- Public provider calls run in the browser. There is no server-side proxy, account service, database, durable cache or cross-device sync.
- Open-Meteo's free tier is non-commercial. Commercial usage, attribution and every provider's current terms need review before release.
- Saved places are geocoded only when the user explicitly searches; no automatic or background location tracking occurs.
- Provider availability, public quotas and licensing can change; inspect the current provider terms before deployment.
- The product name and domain have not been cleared for trademark use.

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for the release checklist and provider-specific setup requirements.
