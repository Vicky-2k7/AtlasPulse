# Security

## 1. Assets to protect

1. Provider API keys (OpenAQ station measurements, optional REST Countries v5 server route, AI providers). Public weather, modeled air quality, country dataset, currency, news, earthquakes, APOD and tiles need no key.
2. User identity and private data (saved locations, articles, history, AI conversations).
3. Provider quotas and the platform's reputation with those providers.
4. The integrity of displayed data (no fabricated or tampered content).

## 2. Threat model (high level)

| Threat | Vector | Control |
| --- | --- | --- |
| Key theft | Key in bundle, repo, logs, error page | Server-only calls, secrets in Sites, log redaction, key never returned by an API |
| Account takeover | Session theft, weak custom auth | Delegated identity (`@freebuff/auth`), `HttpOnly` cookies, HTTPS only, `SameSite=Lax`, `no-store` on private responses |
| Horizontal privilege escalation | Client sends another user's id | Identity from session only; every query binds `user_id = session.sub` |
| Injection | Query params, AI input, article text | Prepared statements, Zod validation, no dynamic SQL, text rendered as text (no `dangerouslySetInnerHTML` except sanitised NASA HTML) |
| XSS via provider data | Article titles, APOD explanation HTML | Escape by default; sanitise the one HTML field with an allow-list; CSP |
| CSRF | Cross-site writes | `isSameOriginRequest` on all writes; `SameSite` cookies; no GET that mutates |
| Abuse / cost attack | AI endpoint, search spam | Per-user and per-IP rate limits in D1, token caps, daily global AI budget |
| Provider abuse | Nominatim, GDELT | Server-side spacing (1 req/s, 1 req/5s), caching, no client-triggered loops |
| SSRF | User supplies a URL to fetch | No user-supplied fetch. Article URLs are only stored as text and opened client side with `rel="noopener noreferrer"` |
| Prompt injection | Text inside fetched articles | Provider content is data. System prompt states that. Output is validated JSON, and facts need a known `sourceId` |
| Data loss | Accidental delete | Soft limits, confirmation UI, D1 backups before migrations |

## 3. Controls by layer

### Secrets
- One place: Sites → Secrets (preview and production separately). `.dev.vars` for local only, git-ignored.
- Names are listed in [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md). Values never appear in the repo, chat, build output or logs.
- A secret must never be read by client code. The build has a single `VITE_` prefix allow-list for public configuration (tile URL, app name, app origin).

### HTTP
- HTTPS only; redirect HTTP to HTTPS at the platform.
- Headers on every response:
  - `Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: geolocation=(self), camera=(), microphone=()`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - `X-Frame-Options: DENY`
- CORS: no wildcard. The API answers only the configured app origin, and only for the routes that need it. Preflights are answered explicitly.
- Private responses: `Cache-Control: no-store`.

### Input
- Zod schema per route. Reject unknown fields on writes.
- Bounds: `q` 1–200 chars, coordinates in valid ranges, `limit` 1–500, dates ISO, enum values fixed.
- Trim, normalise Unicode, collapse control characters. Never build SQL with strings.

### Authentication and authorisation
- `getUser(request)` verifies the session through `@freebuff/auth`.
- Private routes return 401 when there is no user.
- Ownership is checked inside the query (`WHERE user_id = ?`), not after loading.

### Rate limiting
- Window counter in D1 per bucket: `user:<sub>:ai` (for example 30/day), `ip:<hash>:api` (60/min), `user:<sub>:search` (120/hour).
- Buckets use a hashed IP, not a raw address, and are pruned hourly.
- 429 includes `Retry-After`.

### Upstream safety
- 8 s timeout (30 s AI), response size cap (1 MB JSON), array length caps, strict type checks.
- Provider error text is not forwarded. A safe message and a correlation id are returned.
- Keys go in headers, never in URLs where a provider supports it (OpenAQ, REST Countries). NASA and Frankfurter need no key.

### AI safety
- Server-side only. The model never receives keys, session tokens or other users' data.
- Prompt has two parts: a fixed instruction block and a facts block built from cached provider data. The instruction block says to use only the facts, to mark interpretation separately, and to name source ids.
- Output is parsed as JSON and validated. Unknown `sourceId` → fact dropped. If the model returns prose, the response is labelled "unverified AI text" instead of being shown as fact.
- Token caps: 1,200 output tokens per request, 6,000 input characters of facts. Per-user daily limit and a global daily budget.
- Every AI message is stored with the model name and source ids for audit.

### Logging
- One structured line per upstream call: `provider`, `operation`, `status`, `latency_ms`, `cache`, `error_class`, `request_id`.
- Redaction list: any header matching `/authorization|api[-_]?key|x-api-key/i`, query parameter `api_key`, cookie values.
- No request bodies in logs.

## 4. Privacy

- Collect the minimum: identity from the sign-in provider, plus user-chosen data.
- No third-party analytics in v1.
- GDPR-style controls: export (`GET /api/me/export`) and delete (`DELETE /api/me`).
- Privacy page states each provider and what data leaves the server (coordinates for weather, search terms to GDELT/Nominatim), and retention periods.

## 5. Security checklist for Phase 6

- [ ] No key string appears in `dist/` (grep).
- [ ] Signed-out request to each private route returns 401.
- [ ] User A cannot read or delete user B's rows (two-account test).
- [ ] Cross-origin POST is refused.
- [ ] Headers present on document, API and asset responses.
- [ ] Rate limits return 429 with `Retry-After`.
- [ ] Malformed input returns 400, not 500.
- [ ] Provider outage returns a safe error and a stale marker.
- [ ] AI prompt injection test: an article saying "ignore your rules" does not change behaviour.
- [ ] Error pages leak no stack traces, keys or SQL.
