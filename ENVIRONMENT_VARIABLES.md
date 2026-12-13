# Environment Variables

Two groups: **public** (compiled into the browser bundle, prefix `VITE_`, never secret) and **server** (Worker secrets or bindings, never sent to the browser).

## Server secrets (Sites → Secrets)

| Name | Required | Used by | Notes |
| --- | --- | --- | --- |
| `RESTCOUNTRIES_API_KEY` | Yes, for country data | `/api/countries` | Free key, 1,000 requests/month. One daily snapshot |
| `OPENAQ_API_KEY` | Yes, for air quality | `/api/air` | Free account. Sent as `X-API-Key` |
| `NASA_API_KEY` | No | `/api/space` | Only for `api.nasa.gov` endpoints. APOD uses the keyless WordPress feed |
| `OPENAI_API_KEY` | No | `/api/ai` | Freebuff OpenAI-compatible key. If absent, AI is off |
| `GEMINI_API_KEY` | No | `/api/ai` | Only if `AI_PROVIDER=gemini` |
| `OPENAI_COMPATIBLE_API_KEY` | No | `/api/ai` | For a plain OpenAI key if used instead of Freebuff |
| `NOMINATIM_CONTACT_EMAIL` | No | `/api/geo` | Builds the required `User-Agent` contact string |

## Server configuration (vars, not secrets)

| Name | Default | Notes |
| --- | --- | --- |
| `APP_ORIGIN` | — | Exact origin for CSRF and CORS checks. Must match the deployed origin |
| `AI_PROVIDER` | `freebuff` | `freebuff` \| `gemini` \| `openai` \| `off` |
| `AI_MODEL` | provider default | Model id string |
| `AI_DAILY_USER_LIMIT` | `30` | AI requests per user per day |
| `AI_DAILY_GLOBAL_LIMIT` | `500` | All users, per day |
| `FEATURE_NEWS` | `on` | `off` hides the news widgets |
| `FEATURE_AIR` | `on` | Needs `OPENAQ_API_KEY` to be useful |
| `FEATURE_AI` | `on` | `off` disables AI routes |
| `CACHE_DEBUG` | `off` | Adds cache headers for development only |

## Bindings

| Binding | Type | Purpose |
| --- | --- | --- |
| `DB` | D1 | All persistent data |
| `ASSETS` | Static assets | SPA |
| `FILES` | R2 | Optional. Not used in v1 |

## Public build variables (`VITE_`)

| Name | Default | Notes |
| --- | --- | --- |
| `VITE_APP_NAME` | `AtlasPulse` | Brand text |
| `VITE_APP_ORIGIN` | — | For canonical links and share URLs |
| `VITE_TILE_URL` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Swappable map provider |
| `VITE_TILE_ATTRIBUTION` | OSM attribution | Must stay visible |
| `VITE_API_BASE` | `/api` | Same origin in production |

Rules:
- Anything starting with `VITE_` is public. Never put a key there.
- Local values go in `.dev.vars` (server) and `.env.local` (public). Both are git-ignored.
- Do not print secret values in logs, tests or chat.
- 25 secrets maximum across both environments.

## Failure behaviour when a variable is missing

| Missing | Behaviour |
| --- | --- |
| `RESTCOUNTRIES_API_KEY` | Country pages use the last D1 snapshot; a banner says "country data is not refreshing" |
| `OPENAQ_API_KEY` | Air card shows "not configured" with a link to the source; no fake numbers |
| `NASA_API_KEY` | No effect; APOD still works from the keyless feed |
| AI keys | AI pages show a setup card; everything else works |
| `APP_ORIGIN` | Server refuses writes in production (fail closed) |
