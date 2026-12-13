# API Integrations

All results below were produced by real HTTP calls on 2026-12-13 from this machine. "Verified" means a response was received and inspected. It is not a guarantee for future availability.

## Summary matrix

| Provider | Purpose | Key | Verified | Status | Main limit | Cache |
| --- | --- | --- | --- | --- | --- | --- |
| Open-Meteo | Weather, forecast, air quality | No | Yes 200 | Ready | 10k/day, 5k/h, 600/min free, **non-commercial** | 15 min |
| GDELT DOC 2.0 ArtList | News search | No | 429 x4 | Degraded from this IP | 1 request / 5 s asked; 250 records max | 10 min |
| GDELT Context 2.0 | News with matching sentence, 72 h | No | Yes 200 | Ready as primary news | same throttle | 10 min |
| Frankfurter | FX reference rates | No | Yes 200 | Ready | Not stated; be polite | 6 h |
| USGS FDSN | Earthquakes | No | Yes 200 | Ready | Use `limit`, be modest | 5 min |
| REST Countries v5 | Country profiles | **Yes** | v3.1 dead, v5 needs key | Blocked until key | Free 1,000 req/month; 20 req/10 s | 24 h snapshot |
| NASA APOD (WordPress JSON) | Image of the day | No | Yes 200 | Ready | WordPress API, `per_page` ≤ 25 | 3 h |
| NASA api.nasa.gov (optional) | Other NASA data | Yes | 503 on APOD | Optional | 1,000/h with key, 30/h DEMO_KEY | as used |
| OpenAQ v3 | Air quality | **Yes** | 401 without key | Blocked until key | 60/min, 2,000/h | 30 min |
| Nominatim | Geocoding | No | 200 with UA + Referer, 403 without | Ready with care | 1 req/s absolute max, UA + Referer required | 24 h |
| OSM tiles / Leaflet | Map base | No | n/a | Ready | Tile usage policy; attribution required | browser |

## A. Open-Meteo — weather

- Base: `https://api.open-meteo.com/v1/forecast`
- Verified request: `current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code&daily=sunrise,sunset&timezone=auto&latitude=51.5&longitude=-0.12` → 200, 988 bytes. Response contains `current`, `current_units`, `daily`, `timezone`, `elevation`.
- Hourly forecast: add `hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m`.
- Daily: `daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset`.
- Air quality is a separate host: `https://air-quality-api.open-meteo.com/v1/air-quality` with `current=pm2_5,pm10,european_aqi`.
- Limits (their terms page): free is for non-commercial use, under 10,000 calls/day, 5,000/hour, 600/minute. Commercial use requires a paid plan. **This is a business decision, not only a technical one.**
- Licence: CC-BY 4.0, attribution "Weather data by Open-Meteo.com" required.
- Mapping: WMO weather code → label and icon in `lib/wmo.ts`.

## B. GDELT — news

Base: `https://api.gdeltproject.org/api/v2/doc/doc`

Two modes were tested:

1. `mode=artlist&format=json&maxrecords=N&timespan=1d&sort=datedesc`
   - HTTP 429 on all four attempts (gaps of 6 s, 22 s, 45 s), body: "Please limit requests to one every 5 seconds…".
2. `mode=timelinevol&format=json&timespan=7d` → 200, timeline series returned.
3. Context API `https://api.gdeltproject.org/api/v2/context/context?query=earthquake&format=json&maxrecords=2` → 200 with real articles: `url`, `title`, `seendate`, `socialimage`, plus matching context text.

Design response:
- Primary feed: Context 2.0 (72 h window). It also gives a sentence to quote, which makes AI summaries groundable.
- Secondary: ArtList with a strict one-call-per-5-seconds limiter and a D1 cache; treat 429 as expected and show the last successful fetch.
- Never synthesise a headline. If both modes fail, the news card shows "News temporarily unavailable" with the last update time and the provider's status page link.
- Fields used: `url`, `title`, `domain`, `language`, `sourcecountry`, `seendate`, `socialimage`. No article body is returned by GDELT. AI summaries must therefore use headline + matching sentence + the user's own pasted text, and say so.
- Archive window: latest 3 months for articles, 72 h for Context. Time filtering uses `timespan` or `startdatetime`/`enddatetime`.
- Attribution: "News discovery by GDELT Project", with the article's own domain shown next to each headline.

## C. Frankfurter — currency

- Base v2: `https://api.frankfurter.dev/v2`
- Verified:
  - `GET /v2/rates?base=USD` → 200, array of `{date, base, quote, rate}`.
  - `GET /v2/rate/EUR/USD` → 200 `{date, base, quote, rate}`.
  - `GET /v2/currencies` → 200, includes `type: "fiat" | "crypto"`.
  - `GET /v1/2025-01-02..2025-01-06?base=EUR&symbols=USD` → 200 time series. v1 still serves history.
- These are daily reference rates, ECM-sourced. UI wording: "Reference rate, published 2026-12-13", never "live market price".
- Filter to `type=fiat` for the main converter; show crypto only behind an explicit toggle, labelled as reference data.
- Cache 6 h, plus last-updated date shown on every widget.

## D. USGS — earthquakes

- Base: `https://earthquake.usgs.gov/fdsnws/event/1/query`
- Verified: `format=geojson&starttime=2026-12-10&minmagnitude=4.5&limit=2` → 200. Response is a GeoJSON `FeatureCollection` with `metadata` and `features[]`, properties `mag`, `place`, `time`, `url`, `detail`, geometry `coordinates [lon, lat, depth]`.
- Useful params: `minmagnitude`, `maxmagnitude`, `starttime`, `endtime`, `limit`, `orderby=time`, `eventtype=earthquake`.
- No key. Public, US Government data, no copyright.
- Cap `limit` at 500. Cache 5 min. Always show event time in the user's local time and the UTC time.

## E. REST Countries — countries

**Important finding.** `https://restcountries.com/v3.1/...` now answers 301 to a static file that returns:

```json
{"success": false, "errors": [{"code": "countries.version_deprecated", "message": "... migrate to our new version (v5)."}]}
```

- Current API: `https://api.restcountries.com/countries/v5`, `Authorization: Bearer <key>`.
- Shape is JSON:API-like: `{ data: { objects: [...], meta: {...} } }`. Field names changed (for example `names.common`, `codes.alpha_2`, `flag.emoji`).
- Endpoints: `GET /countries/v5?limit=100&response_fields=...`, `/name?q=`, `/code?q=`, `/names.common?q=`, `/capitals/{name}`, `/borders/{code}`.
- Limits: free 1,000 requests/month, 20 requests/10 s at the edge. Premium fields (for example `leaders`) are paid.
- Design response: one daily snapshot of ~250 countries into D1 (2 requests/day ≈ 60/month). All country pages read D1. Flags use the REST Countries flag CDN or `flagcdn.com`.
- Fallback if the key is missing: the country explorer shows data from the last snapshot only, and a clear "country data unavailable" state. No invented profiles.

## F. Maps

- Leaflet 1.9.4 + OpenStreetMap raster tiles. Attribution rendered permanently: "© OpenStreetMap contributors".
- Geocoding: Nominatim `/search?format=jsonv2&limit=5&addressdetails=1`.
  - Verified 403 when no `Referer` was sent, 200 with `User-Agent: AtlasPulse/0.1 (url; contact)` and `Referer: <app origin>`.
  - Policy: absolute max 1 request/second for the whole application, not per user. Cache 24 h in D1. No bulk geocoding, no autocomplete against the public service on every keystroke.
  - Autocomplete uses local data first (countries + cached cities). Nominatim is called only on submit, or after 500 ms idle with a server-side limiter.
- Map tiles are loaded by the browser, not proxied. `VITE_TILE_URL` makes the provider configurable.

## G. NASA

- **Legacy APOD `https://api.nasa.gov/planetary/apod?api_key=...` returned HTTP 503** ("upstream connect error… connection timeout").
- **Working source:** `https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1` → 200, real entry for 2026-12-13 ("Geminid Meteors over MAGIC Telescopes").
  - Fields: `date`, `post_id`, `title`, `permalink`, `media_type` (`image|video|iframe`), `explanation`, `credit`, `copyright`, `alt`, `url`, `hdurl`.
  - Single date: `/apod-basic/{YYMMDD}`. Range: `?date_from=YYMMDD&date_to=YYMMDD`. `per_page` max 25.
  - Note: `explanation` can contain HTML. Sanitise before render.
- Optional secondary: `api.nasa.gov` with a server key for other endpoints; 1,000 requests/hour. `DEMO_KEY` is 30/hour, 50/day and is for development only.
- Cache 3 h. Always link to the APOD permalink and show the credit line.

## H. OpenAQ — air quality

- Verified without a key: `GET https://api.openaq.org/v3/locations?limit=1` → 401 `{"message":"Unauthorized. A valid API key must be provided in the X-API-Key header."}`
- Key: free account at `explore.openaq.org/register`, header `X-API-Key`.
- Endpoints: `/v3/locations?coordinates=lat,lon&radius=25000&limit=5`, `/v3/locations/{id}/latest`, `/v3/sensors/{id}/measurements/hourly`, `/v3/sensors/{id}/measurements/daily`.
- Limits: 60/minute, 2,000/hour.
- Data reality: station coverage is uneven and some sensors report late. UI must show station name, last measurement time and "no recent data" when the newest reading is older than 24 h.
- PM2.5 and PM10 are the only pollutants in scope. Units are µg/m³. Do not convert to an AQI number unless the index formula and source are named; show raw values plus the Open-Meteo European AQI where available, labelled by source.

## Uniform handling rules

1. Timeout 8 s (AI 30 s). Abort and classify as `UPSTREAM_TIMEOUT`.
2. Retry: 2 attempts, exponential backoff with jitter, only for network errors, 5xx and 429.
3. 401/403 from a provider → `NOT_CONFIGURED` or `PROVIDER_BLOCKED`, logged, never retried.
4. Cache key includes every query parameter that changes the result, normalised and lower-cased.
5. Every response carries `provider`, `fetchedAt`, `stale`, and the attribution string.
6. Provider failures are counted in `provider_status`; a status page at `/status` (About page section) reads it.
7. Log lines: provider, route, status code, latency, cache hit, error class. Never a key, never a full body.
