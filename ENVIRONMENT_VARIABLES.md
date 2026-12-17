# Environment Variables

Updated 2026-12-17. The browser reads only public `VITE_*` settings. Server secrets are read only by `server/worker.mjs` (Node/Worker) and `services/intelligence/` (Python), never by the browser bundle. A template is in `.env.example`.

## Public browser settings

These values are compiled into the browser bundle. They must not contain secrets.

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_TILE_URL` | No | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Raster tile template used by Leaflet |
| `VITE_TILE_ATTRIBUTION` | No | OpenStreetMap attribution link | Attribution HTML rendered in the map |
| `VITE_INTELLIGENCE_ENDPOINT` | No | empty | URL that receives AtlasPulse Intelligence requests. Use the Python service directly (`http://127.0.0.1:8788/api/intelligence`) or a same-origin worker path (`/api/intelligence` in production with `INTELLIGENCE_SERVICE_URL` set). When empty, AtlasPulse Intelligence and the Daily Briefing run in Demo Mode and call no model. |
| `VITE_COUNTRIES_ENDPOINT` | No | empty | Optional same-origin server route (for example `/api/countries`) that uses `RESTCOUNTRIES_API_KEY`. When empty, the browser loads the public REST Countries dataset snapshot via jsDelivr (raw GitHub fallback), which needs no key. |
| `VITE_AIR_STATIONS_ENDPOINT` | No | empty | Optional same-origin worker route (for example `/api/air`) for OpenAQ ground-station measurements. When empty, the Air Quality page shows setup instructions and makes no station request; modeled Open-Meteo CAMS estimates still load. |

Set optional public overrides in `.env.local` in the project root, then restart Vite. Tile attribution must comply with the selected tile provider's terms.

## Server-only variables — Node worker (`server/worker.mjs`)

Read only by the worker. Do not prefix these with `VITE_`.

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `RESTCOUNTRIES_API_KEY` | No | empty | Bearer authorization for REST Countries v5 in `/api/countries`. Without it the route returns `503 NOT_CONFIGURED`. |
| `RESTCOUNTRIES_BASE_URL` | No | `https://restcountries.com/v5` | REST Countries v5 base URL override |
| `OPENAQ_API_KEY` | No | empty | `X-API-Key` for OpenAQ v3 in `/api/air`. Without it the route returns `503 NOT_CONFIGURED`. |
| `OPENAQ_BASE_URL` | No | `https://api.openaq.org/v3` | OpenAQ v3 base URL override |
| `INTELLIGENCE_SERVICE_URL` | No | empty | Origin of the Python intelligence service (for example `http://127.0.0.1:8788`). The worker proxies `/api/intelligence` and `/api/briefing` there. Without it the routes return `503 NOT_CONFIGURED`. |

## Server-only variables — Python service (`services/intelligence/`)

Read only by the Python process. The Vite dev server and the browser do not read these.

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `INTELLIGENCE_API_URL` | For live AI | empty | OpenAI-compatible chat completions URL |
| `INTELLIGENCE_API_KEY` | For live AI | empty | Bearer key for that model endpoint |
| `INTELLIGENCE_MODEL` | For live AI | empty | Model name sent to the endpoint |
| `INTELLIGENCE_HOST` | No | `127.0.0.1` | Bind address for the Python HTTP server |
| `INTELLIGENCE_PORT` | No | `8788` | Bind port |
| `ALLOWED_ORIGINS` | No | `http://127.0.0.1:5173,http://localhost:5173` | Comma-separated browser origins allowed by the Python CORS policy. Use `*` only for a deliberate public API. |
| `INTELLIGENCE_PROVIDER_TIMEOUT` | No | `8` | Seconds per public fact request |
| `INTELLIGENCE_MODEL_TIMEOUT` | No | `30` | Seconds per model request |

All three `INTELLIGENCE_API_*`/`INTELLIGENCE_MODEL` values must be set on the Python service for live answers. If any is missing, the Python service returns `503 NOT_CONFIGURED` and the browser stays in AtlasPulse Intelligence Demo Mode. Provider selection stays on the server; the browser UI has no provider-selection controls. The worker no longer reads the model variables; it only knows `INTELLIGENCE_SERVICE_URL`.

## How the pieces connect

```
Browser --VITE_INTELLIGENCE_ENDPOINT--> Python service  (direct HTTP JSON + CORS)
Browser --/api/intelligence----------> Node worker --INTELLIGENCE_SERVICE_URL--> Python service
```

- Direct browser call locally: `VITE_INTELLIGENCE_ENDPOINT=http://127.0.0.1:8788/api/intelligence` and `ALLOWED_ORIGINS` must include the browser origin (`http://127.0.0.1:5173` by default).
- Worker proxy: set `VITE_INTELLIGENCE_ENDPOINT=/api/intelligence` and `INTELLIGENCE_SERVICE_URL` on the worker. No CORS is needed for same-origin calls.

## Demo Mode

Demo Mode is a local preference (`atlaspulse.preferences`, `demoMode`), switched in `Settings → Offline demo mode`. It needs no environment variable. When on, every provider adapter returns deterministic sample data from `src/features/demo/demoData.ts` and makes no external data request. AtlasPulse Intelligence also uses Demo Mode whenever `VITE_INTELLIGENCE_ENDPOINT` is empty.

## Status

- Live and working without credentials: Open-Meteo (weather, geocoding, modeled CAMS air quality), REST Countries public dataset snapshot (jsDelivr/raw GitHub), Frankfurter, GDELT (fixture in local browser checks), USGS, NASA APOD, OpenStreetMap tiles.
- Optional and untested with real keys: OpenAQ v3 via `/api/air` (`OPENAQ_API_KEY`), REST Countries v5 override via `/api/countries` (`RESTCOUNTRIES_API_KEY`), live Python AI service routes.
- No credential is required to run the prototype, the demo engine or any test suite.
- `.env.local` and `.env` are git-ignored; `.env.example` contains placeholders only.

## Local file guidance

- Never place an API key in `VITE_*`, frontend source, browser storage, test fixtures or chat.
- `/api/health` (worker) and `/health` (Python) report configuration status without exposing values.
- No `.env` or secret file is present in the repository.
- The public dataset snapshot URL and the jsDelivr/flagcdn hosts can be changed only in source; they contain no secret.
