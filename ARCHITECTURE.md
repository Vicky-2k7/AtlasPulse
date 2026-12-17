# Architecture

Phase 0 document. Describes the intended system, not yet built code.

## 1. Platform facts (inspected, not assumed)

Checked on the local machine and with the Freebuff tooling, 2026-12-13:

| Fact | Result |
| --- | --- |
| Machine | Windows 11, Git Bash. Node 25.8.0, npm 11.11.0, Bun 1.4.2 |
| Workspace | Empty. No git repository yet |
| Freebuff Sites runtime | Cloudflare Workers. ES module fetch handlers, static assets, Hono supported |
| Not supported by Sites | Node/Bun servers, containers, Python, native addons, persistent disk, daemons, building on the server |
| Storage | D1 (SQL, `env.DB`) and R2 (`env.FILES`), separate for preview and production |
| Auth | `@freebuff/auth`, Sign in with Freebuff. Package version 0.1.0 |
| Realtime | Available (rooms + presence). Not needed for AtlasPulse |
| Scheduled jobs | **No cron trigger in the Sites deploy model.** Background refresh must run inside a request with `ctx.waitUntil`, or on a request path that checks freshness |
| Secrets | Sites → Secrets, or `set_secret`. Limit: 25 across both environments |
| Deploy | `sites deploy` with a manifest. Preview and production are separate environments |

**Consequence:** there is no separate backend host and no scheduled worker. The design is one Worker that serves the SPA and the REST API, refreshes provider data lazily (stale-while-revalidate), and stores the result in D1. This is the only design that works on this platform without extra services.

## 2. System shape

```
Browser (SPA, React)
   |  fetch /api/*
   v
Cloudflare Worker (Hono)
   |-- routes/api/*            thin HTTP layer, validation, rate limits
   |-- services/providers/*    one module per provider
   |-- services/cache.ts       D1-backed cache + SWR + dedupe
   |-- services/ai/*           provider adapter, prompts, usage limits
   |-- db/*                    D1 queries, prepared statements only
   |-- lib/*                   errors, logging, time, sanitise
   v
D1  (users, preferences, saved items, cache, usage, snapshots)
```

Static assets are served from the Worker with `env.ASSETS.fetch(request)`. Unknown non-API paths fall back to `index.html` for client routing.

## 3. Layers

### 3.1 Presentation
- Vite build, hash or history routing with a Worker SPA fallback.
- React context for session, theme and units.
- TanStack Query for server state: caching, retries, loading and error states.
- No provider keys, no provider URLs in the bundle. The browser only calls `/api/*`.

### 3.2 API layer (Worker)
- Route per domain: `/api/weather`, `/api/news`, `/api/currency`, `/api/earthquakes`, `/api/countries`, `/api/air`, `/api/space`, `/api/geo`, `/api/ai`, `/api/me/*`, `/api/health`.
- Zod validation of every query and body at the edge of the route.
- Uniform response envelope: `{ data, meta: { provider, fetchedAt, expiresAt, stale, degraded }, error }`.
- Uniform error codes: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`, `UPSTREAM_TIMEOUT`, `UPSTREAM_ERROR`, `NOT_CONFIGURED`, `NOT_FOUND`.

### 3.3 Provider modules
Each provider is one module with the same contract:

```ts
interface Provider<Req, Raw, Out> {
  id: string;                       // 'open-meteo'
  buildUrl(req: Req): string;
  fetchRaw(req: Req, env: Env): Promise<Raw>;   // timeout + retry
  normalise(raw: Raw, req: Req): Out;           // typed output
  cacheKey(req: Req): string;
  ttlSeconds(req: Req): number;
  attribution: string;
}
```

Rules for every provider module:
- Timeout with `AbortSignal.timeout` (default 8 s, AI 30 s).
- Retry only on network error, 5xx and 429. Max 2 tries, jittered backoff.
- Rate-limit class: shared limiter per provider if the provider asks for spacing.
- Never throw raw provider text to the client. Log a safe summary.
- Treat every response as untrusted: validate types, cap array sizes, escape before render.

### 3.4 Cache
- Table `cache_entries`: key, provider, payload JSON, `fetched_at`, `expires_at`, `stale_until`.
- Read path: fresh → return; expired but within `stale_until` → return stale **and** mark `stale: true`, start refresh with `ctx.waitUntil`; beyond `stale_until` → try refresh, else return a typed `UPSTREAM_ERROR` with the last known time.
- Request deduplication: an in-memory `Map` of in-flight promises per isolate. Two users asking for London weather in the same isolate share one provider call.
- Never present stale data as current. The envelope always carries `fetchedAt` and `stale`.
- Optional D1-backed "refresh lock" row to stop many isolates refreshing at once.

### 3.5 Accounts and data
- Identity comes from `@freebuff/auth`. `user.sub` is the only owner key.
- Every private query filters by `user.sub` from the verified session, never by a client-supplied id.
- Personal responses send `Cache-Control: no-store`.

### 3.6 AI
- `AiProvider` interface with `complete({ system, messages, maxTokens })`.
- Implementations: Freebuff (OpenAI-compatible), Gemini, OpenAI. Selected by `AI_PROVIDER`.
- Grounding rule: the server builds the fact block from data already fetched and cached (articles, weather numbers, quake facts). The prompt must return a JSON object with `summary`, `facts[]` (each with `sourceId` that must match a supplied id) and `interpretation`. The server drops any fact whose `sourceId` is unknown.
- If no key is configured, every other feature works and the AI route returns `NOT_CONFIGURED` with a clear message.
- Limits: per-user daily request count, per-request max tokens, global daily cap. All in `api_usage`.

## 4. Data flow examples

**Dashboard load**
1. SPA calls `/api/dashboard?lat=51.5&lon=-0.12`.
2. Worker resolves the user (optional for public widgets).
3. Parallel: weather (cache 15 min), news (cache 10 min), quakes (cache 5 min), currency (cache 6 h), air (cache 30 min), space (cache 3 h), countries snapshot (D1).
4. Each module returns its own envelope. One failed module degrades one card, not the page.
5. The daily briefing is generated only when a key exists and the user asks for it.

**Search**
1. `/api/search?q=` fans out to: country search in D1, quake place match in cache, news query (debounced 400 ms client side, cached 10 min server side), Nominatim geocode (1 req/s limiter, 24 h cache).
2. Results are grouped by type with provider labels.

## 5. Architecture decisions

### ADR-001: One Worker, not a separate API host
Reason: Sites cannot run a Node server. A second host adds secrets, CORS and cost for no benefit.
Trade-off: provider refresh must be lazy, and CPU time per request is limited. Mitigation: caching in D1, small payloads, no heavy transforms.

### ADR-002: D1 instead of PostgreSQL
Reason: native binding, SQL, transactions, free tier. The schema is portable SQL with no SQLite-only extensions.
Trade-off: single-region writes and a size limit. Acceptable: writes are small user rows; provider data is cached with short TTLs.

### ADR-003: Authentication model
`@freebuff/auth` gives a verified identity, no password hashing, no reset mail, no session table, and no credential leaks. It does **not** provide email/password sign-up or password recovery.

Options:
- **A (recommended).** Sign in with Freebuff. Profile, preferences and all user data in D1 keyed by `user.sub`. Fastest and safest. Specification items "registration with password" and "password recovery" are met by delegated identity instead of a password.
- **B.** Build email/password in the Worker: PBKDF2 via WebCrypto, `sessions` table with hashed tokens, and reset emails through an email service. This adds a mail provider, a token flow, brute-force protection and a larger test surface. It is roughly 2–3 extra days and one new paid or free-tier service.
- **C.** Both: Freebuff sign-in now, email/password later behind the same `Session` interface.

**Decided 2026-12-13: option C, shipped as A.** The first release uses Sign in with Freebuff. Password auth stays behind the same `Session` / `getUser(request)` interface for a later addition.

### ADR-004: Cache in D1, not KV
Reason: no KV binding is offered by Sites. D1 is sufficient at this scale.
Risk: cache reads count as D1 rows read. Mitigation: short key namespace, JSON payload in one row, indexes on `expires_at`.

### ADR-005: Map tiles from OpenStreetMap raster tiles
Reason: requested, no key, no cost. Must show attribution and must not proxy tiles without a policy review. Default: browser loads tiles directly from `tile.openstreetmap.org` with a valid Referer; if usage grows, switch `TILE_URL` to a paid provider. Configurable.

### ADR-006: Country data snapshotted into D1
Reason: REST Countries v3.1 is dead (verified) and v5 requires a key with a 1,000 request/month free quota. A daily snapshot uses 1–2 requests per day and makes the country explorer independent of the provider being up.
Trade-off: country data can be up to 24 h old; UI shows the snapshot time.
Current implementation (2026-12-17): the browser loads a pinned public REST Countries dataset snapshot (`countriesV3.1.json`, 250 records, ODbL 1.0) from jsDelivr with a raw GitHub fallback and a 24 h in-memory cache. It contains population, timezones and calling codes. The D1 snapshot table and optional credential-bearing `/api/countries` route remain the server target.

## 6. Risks that changed the design

- REST Countries legacy API is gone; v5 needs a key (verified 2026-12-13).
- NASA `api.nasa.gov/planetary/apod` returned 503; the WordPress APOD JSON works and needs no key.
- GDELT `ArtList` returned 429 on every one of four attempts; `Context` 2.0 answered. News must tolerate partial failure and show the last update time.
- Nominatim returns 403 without a `Referer` header. Worker requests must set a `User-Agent` and a `Referer`.

## 7. Non-goals for v1

Realtime collaboration, push notifications, native apps, payment, user-uploaded media, multi-language UI, custom AI model training.

## 8. Implemented language boundaries (2026-12-17)

Sections 1–6 describe the original intended design. The current code uses a smaller, working split that keeps the same boundaries:

| Component | Language | Responsibility |
| --- | --- | --- |
| `src/` | TypeScript + React | Browser UI, provider clients, local state, Demo Mode, deterministic Demo Intelligence engine |
| `server/worker.mjs` | JavaScript (Worker/Node) | Optional runtime: static assets with SPA fallback, `/api/health`, `/api/countries`, `/api/air`, proxy for intelligence |
| `services/intelligence/` | Python 3 (standard library) | Live AI backend: fetch public facts, build grounded prompts, call an OpenAI-compatible model, validate output, serve answers and Daily Briefing |
| `scripts/`, `server/worker.test.mjs` | JavaScript (Node) + Bash | Browser verification, live/audit screenshots, worker tests, setup and full check scripts |
| `migrations/0001_init.sql` | SQL (D1/SQLite) | Target persistent schema: users, preferences, saved locations, widgets, AI history, cache, country/news/earthquake snapshots, air-quality history, rate limits |
| `services/intelligence/tests/` | Python | Service, grounding, fact and HTTP tests |

Communication:

- Browser → public providers: direct HTTPS in live mode (weather, geocoding, modeled CAMS air quality, public country dataset snapshot, currency, news, earthquakes, APOD, tiles); no external calls in Demo Mode. Optional OpenAQ stations go through the Node worker `/api/air` so the key stays server-side.
- Browser → intelligence: JSON POST `{question}` or `{type:"briefing"}` to `VITE_INTELLIGENCE_ENDPOINT`, with the response contract in `src/features/intelligence/types.ts`. The endpoint may be the Python service directly (with CORS from `ALLOWED_ORIGINS`) or the Node worker.
- Node worker → Python: when `INTELLIGENCE_SERVICE_URL` is set, `/api/intelligence` and `/api/briefing` forward the request body and preserve the status/JSON response. Without it they return `503 NOT_CONFIGURED`.
- Python → providers/model: fetches GDELT, USGS, Frankfurter and NASA APOD facts, prompts the model for JSON, drops facts with unknown `sourceId`s, and returns live-shaped JSON.
- If no `VITE_INTELLIGENCE_ENDPOINT` is configured, the browser uses Demo Mode and no server is called.

Python is used for the AI/grounding backend because it is a server-side data-processing and model-orchestration task. UI code, provider clients and the existing worker stay in TypeScript/JavaScript. See `services/intelligence/README.md` for setup and tests.
