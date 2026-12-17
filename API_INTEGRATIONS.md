# API Integrations

Updated 2026-12-17. In live mode, requests from the browser go directly to public providers. A successful probe means the endpoint returned the inspected response at that time; it is not an uptime or licensing guarantee.

## Status

| Provider | Use in AtlasPulse | Authentication | Current status | Cache |
| --- | --- | --- | --- | --- |
| Open-Meteo Forecast | Current weather, hourly and daily forecast | None | Live in browser; response validated | 15 min, memory only |
| Open-Meteo Geocoding | Debounced live place suggestions in the location dialog | None | Live in browser (verified for Hyderabad on 2026-12-17); user selects a result | 24 h, memory only |
| Open-Meteo Air Quality (CAMS) | Modeled PM2.5, PM10, US AQI and hourly series | None | Live in browser (verified 2026-12-17); labelled "Modeled estimate, not a station measurement" | 30 min, memory only |
| Frankfurter v2 | Blended reference rates, conversion, table and history | None | Live in browser; contributors and dates preserved | 6 h, memory only |
| GDELT Context 2.0 | News search with matching context | None | Live implementation; browser checks use a fixture because DNS failed locally on 2026-12-17 | 10 min, memory only |
| USGS FDSN | Earthquake list, statistics, map layer and globe | None | Live in browser; GeoJSON normalized | 5 min, memory only |
| NASA APOD WordPress feed | Astronomy image/video/embed by date | None | Live in browser; media resolved from feed fields | 3 h, memory only |
| REST Countries dataset snapshot | 250 country profiles (search, region filter, comparison, flags) | None | Live in browser via jsDelivr with raw GitHub fallback (verified 2026-12-17) | 24 h, memory only |
| REST Countries v5 (optional) | Optional server-route override for country profiles | Bearer key | Optional; worker `/api/countries` implemented, untested with a key. Public dataset is the default | None |
| OpenAQ v3 (optional) | Ground-station PM2.5/PM10 measurements near a place | `X-API-Key` | Optional; worker `/api/air` implemented, untested with a key. Unconfigured state shows `OPENAQ_API_KEY` setup instructions; Demo Mode shows labelled sample readings | None |
| AI model (AtlasPulse Intelligence) | Grounded answers and Daily Briefing | Server credential | Demo engine works with no model. Python service (`services/intelligence/`) implements live grounded answers; Node worker proxies when `INTELLIGENCE_SERVICE_URL` is set. Live model route untested, no model called | Demo: none; live: none |
| OpenStreetMap raster tiles | Interactive map base | None | Live in browser with attribution | Provider controlled |

The browser cache has a 100-entry cap and is lost on page/module restart. When a provider fails after a cached value expires, the app may show the previous response with a stale label and warning. Live failures never silently switch to demo or fixture data.

## Demo Mode

Demo Mode (`Settings → Offline demo mode`, stored in `atlaspulse.preferences`) is a global switch independent of provider availability. When on:

- `src/features/demo/demoData.ts` supplies deterministic sample data for weather, currency, news, earthquakes, APOD, place search, countries and air.
- Provider adapters return responses marked `demo: true` without any external request.
- The layout banner, page badges and source labels mark demo data; headings use "Demo:" where applicable.
- The demo APOD illustration is local (`/demo-apod.svg`), not a NASA image.
- Turning Demo Mode on or off clears the in-memory provider cache and refreshes visible data.

Demo Mode is not a live feed and must not be presented as one.

## AtlasPulse Intelligence

- The UI talks only to `src/features/intelligence/engine.ts`.
- **Demo mode (default):** when `VITE_INTELLIGENCE_ENDPOINT` is empty, `askIntelligence` and `getDailyBriefing` return deterministic answers and a Daily Briefing labelled as demonstrations. No network request and no AI model call. Facts, sources, interpretation and disclaimer are shown separately.
- **Live mode:** when `VITE_INTELLIGENCE_ENDPOINT` is set, the browser POSTs `{question}` or `{type:"briefing"}` to that endpoint. The live backend is the Python service in `services/intelligence/` (standard library only). It owns provider choice and model keys. It retrieves public facts (GDELT news, USGS earthquakes, Frankfurter EUR/USD, NASA APOD), prompts an OpenAI-compatible model for JSON, validates the response, drops facts with unknown `sourceId` values and returns JSON matching `src/features/intelligence/engine.ts`. The endpoint can be the Python service directly (with CORS from `ALLOWED_ORIGINS`) or the Node worker, which proxies `/api/intelligence` and `/api/briefing` to Python when `INTELLIGENCE_SERVICE_URL` is set. Missing configuration returns `503 NOT_CONFIGURED` and the UI shows the server-not-configured error. The Python service was tested with injected fake transports; no live model was called.
- The same Daily Briefing component appears on the personal dashboard (`/my-dashboard`).
- No provider-selection cards are shown in the user UI. No API key is read or stored by the browser.

## Current public integrations

### Open-Meteo

- Forecast: `https://api.open-meteo.com/v1/forecast` with current, hourly and daily fields, coordinates and automatic timezone.
- Geocoding: `https://geocoding-api.open-meteo.com/v1/search`; the dialog debounces typing by 300 ms, shows live suggestions with region, country, timezone and population, supports arrow keys/Enter/Escape, marks already-saved duplicates and lets the user choose a result (or enter coordinates manually) before saving.
- Air quality: `https://air-quality-api.open-meteo.com/v1/air-quality` with `current=pm10,pm2_5,us_aqi,ozone,nitrogen_dioxide` and hourly `pm2_5,pm10`, `timezone=auto`. Values are CAMS global model estimates, not ground-station measurements, and the UI says so on every reading. US AQI categories use the provider value only.
- Response fields are validated before use. Weather, geocoding and air-quality data are attributed in the UI. Weather page shows the location's local time from the returned timezone and the device clock.
- The [pricing page](https://open-meteo.com/en/pricing) lists the free Standard API as non-commercial with attribution. Commercial use requires a subscription. No paid plan is configured.

### Frankfurter

- The v2 service blends rates from central banks and other official sources. The UI requests `expand=providers` and displays contributing provider keys and observation dates.
- Single rate: `GET https://api.frankfurter.dev/v2/rate/EUR/USD?expand=providers`; response includes `{date, base, quote, rate, providers[]}`.
- Table: `GET /v2/rates?base=EUR&quotes=USD,GBP&expand=providers`; response is an array of rate records.
- History: `GET /v2/rates?from=YYYY-MM-DD&to=YYYY-MM-DD&base=EUR&quotes=USD&expand=providers`; rendered as a daily series and cached for six hours.
- Values are labelled daily reference rates, never market quotes. Frankfurter's code is MIT; underlying contributor data can have its own terms. See [API documentation](https://frankfurter.dev/), [methodology](https://frankfurter.dev/methodology/) and [license](https://frankfurter.dev/license/). No global commercial-rights claim is made.

### GDELT Context 2.0

- Endpoint: `https://api.gdeltproject.org/api/v2/context/context` with `query`, `format=json`, `maxrecords=50` and `timespan`.
- Query, topic, country code and domain filters are validated and sent to GDELT. Results link to publishers and show domain/context. The client spaces requests by at least five seconds per tab; this is not a shared server limiter.
- On 2026-12-17 `api.gdeltproject.org` did not resolve from the audit machine (`curl` failed, browser `ERR_NAME_NOT_RESOLVED`). Browser checks therefore answer GDELT with a fixture. Earlier probes returned 200. Review [GDELT terms](https://www.gdeltproject.org/) before use.

### USGS FDSN event API

- Endpoint: `https://earthquake.usgs.gov/fdsnws/event/1/query`, GeoJSON with `starttime`, `minmagnitude`, `limit=500`, `orderby=time` and `eventtype=earthquake`.
- `FeatureCollection.features[]` is validated and normalized from `properties` and coordinates. Place and sort filters operate on returned records.
- Links open the original USGS event. See [USGS copyright guidance](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits). The app caps each query at 500 records.

### NASA APOD

- Endpoint: `https://science.nasa.gov/wp-json/wp/v2/apod-basic/{YYMMDD}` (not the legacy `api.nasa.gov/planetary/apod`, which returned 503 previously).
- **Media resolution fix:** the feed's `url` is the article page, not always the image. The provider now resolves an image from `hdurl`, then an image `url`, then `basic_html` `og:image`; video from `basic_html` `<video><source src>` or a direct video file URL; embed URLs from `basic_html` iframes or an embeddable `url`. The legacy array/object response shapes are both accepted.
- The space page renders image, video, embed, or a labelled fallback linking to the official NASA entry; it never re-hosts media. Today's entry before publication returns 404 and the UI shows an error with Retry.
- Credits and rights vary by entry. See [NASA image and media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).

### OpenStreetMap tiles

- Leaflet requests tiles from `https://tile.openstreetmap.org/{z}/{x}/{y}.png` by default; visible attribution links to OpenStreetMap contributors. Configurable with `VITE_TILE_URL` and `VITE_TILE_ATTRIBUTION`.
- Follow the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/). No service-level guarantee; not a bulk/offline source. OpenStreetMap data is under ODbL.

### REST Countries dataset (public live source)

- `https://cdn.jsdelivr.net/gh/restcountries/restcountries@bfadee4f951682c29970e53677707bc558e80b74/src/main/resources/countriesV3.1.json`, falling back to the same pinned file on `raw.githubusercontent.com` if jsDelivr fails.
- This pinned REST Countries v3.1 dataset snapshot contains 250 records with name, official name, ISO codes, capital, region, subregion, population, area, languages, currencies, timezones, calling codes, borders, coordinates, flag emoji and flag image URL (flagcdn). The smaller `world-countries` npm package leaves out population and timezones, so it is not used.
- No key is needed. The country explorer searches, filters by region, compares and shows full profiles; rows and profile cards show source attribution (ODbL 1.0).
- The REST Countries public API itself is deprecated/keyed; the snapshot is a static dataset, so population values can lag current estimates and are labelled as a snapshot.

## Credential-dependent providers

### REST Countries v5 (optional server route)

- v3.1 API is deprecated; v5 requires a key (no-key probe returned 301 to a legacy deprecation payload).
- `server/worker.mjs` implements `GET /api/countries?q=` with `Authorization: Bearer RESTCOUNTRIES_API_KEY`, normalizes the response and filters by query. Without the key it returns 503 `NOT_CONFIGURED`.
- Optional: set `VITE_COUNTRIES_ENDPOINT=/api/countries` to prefer this route over the public dataset snapshot. Not tested with a real key. Demo Mode shows eight labelled sample profiles.
- Review the official [REST Countries documentation](https://restcountries.com/) for schema, quota and terms.

### OpenAQ v3 (optional ground stations)

- Calls need `X-API-Key`; no-key probe returned 401 in earlier checks. Modeled Open-Meteo CAMS estimates work without it.
- `server/worker.mjs` implements `GET /api/air?lat=&lon=&radius=` with `X-API-Key: OPENAQ_API_KEY`, coordinate validation and radius bounds; it fetches `locations` and each location's `latest`, normalizes PM2.5/PM10 and adds haversine distance.
- Set `VITE_AIR_STATIONS_ENDPOINT=/api/air` so the Air Quality page can request nearby stations through the worker without exposing the key. When unset, the station panel says not configured and lists the exact setup steps without sending a failed request.
- Not tested with a real key. Demo Mode shows a labelled demo station reading and chart. Verify current API shape, rate limits and dataset licences via [OpenAQ documentation](https://docs.openaq.org/).

### AI model (Python service)

- No model key is configured in this repository. No live model call was made during the audit or tests.
- `services/intelligence/` uses any OpenAI-compatible chat completions endpoint (`INTELLIGENCE_API_URL`, `INTELLIGENCE_API_KEY`, `INTELLIGENCE_MODEL`) with `response_format: json_object`, temperature 0.1 and a 30-second default timeout. Provider and model choice stay on the server. Responses are parsed as JSON; only facts with a known `sourceId` from the collected context are kept; briefing sections with unknown sources fall back to a valid context source; interpretation is separated from facts.
- The service exposes `GET /health` (configuration status, no secrets), `POST /api/intelligence` (question, or briefing when `type` is `briefing`) and `POST /api/briefing`. Unknown routes return JSON 404; wrong methods return JSON 405; CORS allows only origins listed in `ALLOWED_ORIGINS`.
- `server/worker.mjs` proxies `/api/intelligence` and `/api/briefing` to `INTELLIGENCE_SERVICE_URL`, preserving response status and JSON. Without that variable, the worker returns `503 NOT_CONFIGURED`.
- See [services/intelligence/README.md](services/intelligence/README.md) and [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) for setup.

## Shared request handling

- Default request timeout: 8 seconds. Caller cancellation aborts in-flight requests.
- One retry for retryable network, HTTP 429 and HTTP 5xx errors with jittered backoff. HTTP 401 is treated as not configured and 403 as blocked; neither is retried.
- JSON is parsed and provider-specific shapes are validated before normalization. Invalid responses become visible provider errors.
- Failed requests never silently switch to fixture or demo data. A cached response is used only as a clearly labelled stale fallback (live mode).
- Live caches and request spacing are tab-local and in memory. Durable caching, shared rate limiting and secret-bearing integrations need the server runtime.

## Probe evidence

Live public-provider probes ran from this machine during the 2026-12-14 implementation check and were re-run where relevant on 2026-12-17. On 2026-12-17, `api.gdeltproject.org` failed DNS resolution; other public endpoints resolved. Live probes confirmed Open-Meteo geocoding for Hyderabad (`id 1269843`, `17.38405, 78.45636`, `Asia/Kolkata`, `Telangana`, `India`), Open-Meteo Air Quality (`current.pm2_5`, `current.pm10`, `current.us_aqi`, `timezone Asia/Kolkata`) and the jsDelivr country snapshot (HTTP 200, ~1.47 MB, 250 records). A live browser capture (`scripts/capture-qa.mjs`) confirmed suggestions render while typing, selecting Hyderabad fills coordinates/timezone, and weather, air quality, country explorer, dashboard and mobile views render from real providers; screenshots are in `docs/screenshots/qa/`. The NASA APOD WordPress feed returns 404 for today's date until that day's entry is published. The test suite exercises success, invalid response, timeout/retry, demo and stale-fallback behaviour with deterministic fixtures. Credentialed providers (OpenAQ key, REST Countries v5 server route, live AI model) were not tested with keys; their unconfigured responses were tested locally. The Python intelligence service's live flow (fact collection, model request, response validation, HTTP answers and briefings) was tested with injected fake transports only, not against a real model or public host.
