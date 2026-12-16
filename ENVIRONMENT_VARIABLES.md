# Environment Variables

Updated 2026-12-14. This repository currently builds a browser-only Vite application; it has no Worker/API server. Only map-tile overrides are read by the current source code.

## Variables used by this application

| Name | Required | Visibility | Default | Purpose |
| --- | --- | --- | --- | --- |
| `VITE_TILE_URL` | No | Public/browser | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Raster tile template used by Leaflet |
| `VITE_TILE_ATTRIBUTION` | No | Public/browser | OpenStreetMap attribution link | Attribution HTML rendered in the map |

Set optional public overrides in `.env.local` in the project root, then restart Vite. Tile attribution must comply with the selected tile provider's terms. Values prefixed with `VITE_` are compiled into browser code and must be treated as public.

## Credentials and server variables not used yet

The following names describe future integrations only. There are no routes in this project that read them, and adding them to `.env` will not enable these features. Implement a secure server runtime first, then place actual secrets in that platform's secret store.

| Planned secret | Intended use | Current status |
| --- | --- | --- |
| `RESTCOUNTRIES_API_KEY` | Authorization for REST Countries v5 | No server route; country search is unavailable |
| `OPENAQ_API_KEY` | `X-API-Key` for OpenAQ v3 | No server route; air measurements are unavailable |
| `OPENAI_API_KEY` or provider-specific model key | Server-side grounded assistant | No model route; no prompt is sent to a model |
| `NOMINATIM_CONTACT_EMAIL` | Contact metadata if Nominatim is selected in a future geocoder | Nominatim is not used; place search currently uses Open-Meteo |

Do not place any API key in `VITE_*`, the frontend source, local browser storage or chat. The configured public providers (Open-Meteo, Frankfurter, GDELT, USGS and NASA APOD) currently use unauthenticated endpoints.

## Local file guidance

- `.env.local` is for the two public map settings only and is git-ignored.
- `.dev.vars`, `APP_ORIGIN`, D1/R2 bindings, model settings and deployment secrets are not used by this Vite project.
- No credential is required to run the current prototype.
