# Environment Variables

Updated 2026-12-17. The browser reads only public `VITE_*` settings. Server secrets are read only by `server/worker.mjs` at runtime, never by the browser bundle. A template is included in `.env.example`.

## Public browser settings

These values are compiled into the browser bundle. They must not contain secrets.

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_TILE_URL` | No | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Raster tile template used by Leaflet |
| `VITE_TILE_ATTRIBUTION` | No | OpenStreetMap attribution link | Attribution HTML rendered in the map |
| `VITE_INTELLIGENCE_ENDPOINT` | No | empty | URL of the AtlasPulse Intelligence server endpoint (for example `https://your-worker.example.workers.dev/api/intelligence`). When empty, AtlasPulse Intelligence and the Daily Briefing run in Demo Mode and call no model. |

Set optional public overrides in `.env.local` in the project root, then restart Vite. Tile attribution must comply with the selected tile provider's terms.

## Server-only variables

Read only by `server/worker.mjs`. Do not prefix these with `VITE_`. Put real values in the host's secret store or in a git-ignored `.env.local` for local worker runs. The current Vite development server does not read these variables.

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `RESTCOUNTRIES_API_KEY` | No | empty | Bearer authorization for REST Countries v5 in `/api/countries`. Without it the route returns `503 NOT_CONFIGURED`. |
| `RESTCOUNTRIES_BASE_URL` | No | `https://restcountries.com/v5` | REST Countries v5 base URL override |
| `OPENAQ_API_KEY` | No | empty | `X-API-Key` for OpenAQ v3 in `/api/air`. Without it the route returns `503 NOT_CONFIGURED`. |
| `OPENAQ_BASE_URL` | No | `https://api.openaq.org/v3` | OpenAQ v3 base URL override |
| `INTELLIGENCE_API_URL` | No | empty | OpenAI-compatible chat completions endpoint used by `/api/intelligence` and `/api/briefing` |
| `INTELLIGENCE_API_KEY` | No | empty | Server-side key for that model endpoint |
| `INTELLIGENCE_MODEL` | No | empty | Model name sent to the model endpoint |

All three `INTELLIGENCE_*` values must be set for live AI answers. If any is missing, the worker returns `503 NOT_CONFIGURED` and the browser stays in AtlasPulse Intelligence Demo Mode. Provider selection stays on the server; the browser UI has no provider-selection controls.

## Demo Mode

Demo Mode is a local preference (`atlaspulse.preferences`, `demoMode`), switched in `Settings → Offline demo mode`. It needs no environment variable. When on, every provider adapter returns deterministic sample data from `src/features/demo/demoData.ts` and makes no external data request. A server model is never called in Demo Mode for provider data; AtlasPulse Intelligence also uses Demo Mode whenever `VITE_INTELLIGENCE_ENDPOINT` is empty.

## Status

- Live and working without credentials: Open-Meteo, Frankfurter, GDELT, USGS, NASA APOD, OpenStreetMap tiles.
- Credential-dependent and untested with real keys: REST Countries v5, OpenAQ v3, live AI model routes.
- No credential is required to run the prototype or the test suite.
- `.env.local` and `.env` are git-ignored; `.env.example` contains placeholders only.

## Local file guidance

- Never place an API key in `VITE_*`, frontend source, browser storage, test fixtures or chat.
- `/api/health` reports each server-side provider as `configured` or `not_configured` without exposing values.
- No `.env` or secret file is present in the repository.
