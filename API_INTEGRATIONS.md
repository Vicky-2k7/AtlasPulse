# API Integrations

Updated 2026-12-14. Requests from this prototype are made by the browser. A successful probe means the endpoint returned the inspected response at that time; it is not an uptime or licensing guarantee.

## Status

| Provider | Use in AtlasPulse | Authentication | Prototype status | Cache |
| --- | --- | --- | --- | --- |
| Open-Meteo Forecast | Current weather, hourly and daily forecast | None | Connected; JSON is shape-validated | 15 min, memory only |
| Open-Meteo Geocoding | Explicit place search in the location dialog | None | Connected; results are selected by the user | 24 h, memory only |
| Frankfurter v2 | Blended reference rates, conversion, table and history | None | Connected; provider contributions and dates are preserved | 6 h, memory only |
| GDELT Context 2.0 | News search with matching context | None | Connected; 5 s request spacing per browser tab | 10 min, memory only |
| USGS FDSN | Earthquake list, statistics and map layer | None | Connected; GeoJSON is normalized | 5 min, memory only |
| NASA APOD WordPress feed | Astronomy image and entry by date | None | Connected; media is linked, not re-hosted | 3 h, memory only |
| REST Countries v5 | Country search and profiles | Bearer key | Not integrated; current no-key probe returns 401 | None |
| OpenAQ v3 | Air-quality stations and readings | `X-API-Key` | Not integrated; current no-key probe returns 401 | None |
| AI model | Grounded assistant responses | Server credential | Not integrated; no model call is made | None |
| OpenStreetMap raster tiles | Interactive map base | None | Connected in the browser with attribution | Browser/provider controlled |

The browser cache has a 100-entry cap and is lost when the page/module is restarted. When a provider fails after a cached value expires, the app may show that previous response with a stale label and warning. It never labels that fallback as fresh.

## Current public integrations

### Open-Meteo

- Forecast: `https://api.open-meteo.com/v1/forecast` with current, hourly and daily fields, coordinates and automatic timezone.
- Geocoding: `https://geocoding-api.open-meteo.com/v1/search`; the user submits a place query and chooses a result before coordinates are saved.
- Response fields are validated before use. Weather and geocoding data are attributed in the UI.
- The [current pricing page](https://open-meteo.com/en/pricing) lists the free Standard API at 600 calls/minute, 5,000/hour, 10,000/day and 300,000/month. It is non-commercial and requires attribution. Commercial use requires a subscription with a commercial-use licence. No paid plan is configured.

### Frankfurter

- The current v2 service describes rates from 132 central banks and other official sources. By default, rates are blended across available sources; they are not ECB-only. The UI requests `expand=providers` and displays the contributing provider keys and observation dates.
- Single rate: `GET https://api.frankfurter.dev/v2/rate/EUR/USD?expand=providers`; response includes `{date, base, quote, rate, providers[]}`.
- Table: `GET /v2/rates?base=EUR&quotes=USD,GBP&expand=providers`; response is an array of rate records. v2 uses `quotes`; `symbols` on the tested v2 request returned 422.
- History: `GET /v2/rates?from=YYYY-MM-DD&to=YYYY-MM-DD&base=EUR&quotes=USD&expand=providers`; response is a dated array. It is cached for six hours and rendered as a daily series.
- Each `providers[]` entry contains a provider key, its observation date and its rate; `excluded: true` marks an observation left out of the blend. The UI preserves this metadata and links to [Frankfurter's provider key directory](https://frankfurter.dev/providers/).
- The UI labels values as daily reference rates, never market quotes. Frankfurter's current license page says the service code is MIT and underlying rates are public data shared for information; contributing central banks and other sources may have their own terms. See [API documentation](https://frankfurter.dev/), [methodology](https://frankfurter.dev/methodology/) and [license](https://frankfurter.dev/license/). No global commercial-rights claim is made for every upstream source.
- The Frankfurter docs do not state a numeric request quota on the reviewed page. The prototype caches for six hours and retries once; recheck current policy before production use.

### GDELT Context 2.0

- Endpoint: `https://api.gdeltproject.org/api/v2/context/context` with `query`, `format=json`, `maxrecords=50` and `timespan`.
- AtlasPulse filters include query text, topic, country and domain. The first query is sent to GDELT; results link to publishers and show their domain/context.
- Response `articles[]` is validated and normalized from fields such as `url`, `title`, `seendate`, `domain`, `language`, `sourcecountry` and `sentence`.
- The client spaces requests by at least five seconds within a tab. Browser-side throttling and memory caching do not coordinate multiple browsers or devices; a shared service limiter requires a server.
- ArtList is not used; earlier probes were rate-limited. GDELT's terms say its released datasets may be used commercially without fee. That does not transfer rights to underlying publisher articles; AtlasPulse links to publisher sources and does not reproduce article bodies. Review [GDELT terms and documentation](https://www.gdeltproject.org/).

### USGS FDSN event API

- Endpoint: `https://earthquake.usgs.gov/fdsnws/event/1/query`, GeoJSON with `starttime`, `minmagnitude`, `limit=500`, `orderby=time` and `eventtype=earthquake`.
- `FeatureCollection.features[]` is validated, then normalized from `properties` and `[longitude, latitude, depth]` coordinates. Place and sorting filters operate on returned records; time and magnitude are sent to USGS.
- The UI links to the original USGS event. USGS identifies most USGS-authored information as public domain but notes that some material may be third-party; check event content and imagery before reuse. See [USGS copyright and credit guidance](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits). The app caps each query at 500 records; the reviewed FDSN docs do not state a numeric global request quota.

### NASA APOD

- The app uses `https://science.nasa.gov/wp-json/wp/v2/apod-basic/{YYMMDD}`, not the legacy `api.nasa.gov/planetary/apod` endpoint that previously returned 503 in a probe.
- The feed returns an entry with title, explanation, media type, URL, author credit and permalink. The page strips HTML from the explanation, links to the official entry and does not re-host images.
- Credits and rights vary by entry. NASA guidance says some NASA materials are not free of copyright restrictions; preserve the supplied credit/copyright and check the specific entry before reuse. See [NASA image and media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). The feed's numerical request quota was not found in the reviewed documentation; this app caches APOD entries for three hours.

### OpenStreetMap tiles

- Leaflet requests tiles directly from `https://tile.openstreetmap.org/{z}/{x}/{y}.png` by default. Visible attribution links to OpenStreetMap contributors; the endpoint can be configured with `VITE_TILE_URL` and `VITE_TILE_ATTRIBUTION`.
- Follow the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/). The public tile service has no service-level guarantee and is not a bulk/offline tile source. OpenStreetMap data is under ODbL; attribution must remain visible.

## Credentialed providers not connected

### REST Countries v5

- v3.1 is deprecated. The v5 API requires an authorization key; the no-key probe returns HTTP 401. A numeric quota was not confirmed from public documentation in this review; verify current quota and terms before implementation.
- The planned credential must stay on a server route and must never be included in a `VITE_` variable. No route, secret or country dataset is currently configured, so country search is not offered.
- Review the official [REST Countries API documentation](https://restcountries.com/) for current schema, quota, service and reuse terms.

### OpenAQ v3

- Calls require the `X-API-Key` header; the no-key probe returns HTTP 401. Coverage and measurement freshness vary by station. A production implementation must show station identity, measurement time, units and missing/old readings.
- No server proxy, secret or data request is currently configured. The air page retains local location management and explains the missing integration; it does not show an invented measurement or dead station search.
- The current quota was not confirmed because unauthenticated requests are rejected. Before implementation, verify current rate limits and each underlying dataset's licence via [OpenAQ API documentation](https://docs.openaq.org/).

### Assistant model

- The composer validates and records the prompt in the page session, then explicitly reports that no provider is configured. It sends no request to a model.
- Enable only after a server-side credential, source retrieval, response validation, user/data boundaries and usage limits are implemented. See [environment variables](ENVIRONMENT_VARIABLES.md); no model key is configured.

## Shared request handling

- Default request timeout: 8 seconds. Caller cancellation aborts in-flight requests.
- One retry is made for retryable network, HTTP 429 and HTTP 5xx errors, using exponential delay with jitter. HTTP 401 is treated as not configured and 403 as blocked; neither is retried.
- JSON is parsed and provider-specific response shapes are validated before normalization. Invalid responses become visible provider errors.
- Failed requests never silently switch to fixture data. A cached response is used only as a clearly labelled stale fallback.
- All current caches and request-spacing state are tab-local and in memory. Durable shared caching, shared rate limiting and secret-bearing integrations require a server implementation.

## Provider probe evidence

Public provider success probes were run from this machine during the 2026-12-14 implementation check. The test suite separately exercises success, invalid response, timeout/retry and stale fallback behavior with deterministic fixtures. The credentialed-provider 401 probes confirm they are unavailable without keys; no credentialed success check was possible. Exact final HTTP statuses and build/test results are recorded in [TESTING.md](TESTING.md).
