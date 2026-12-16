# Implementation Status

Updated: 2026-12-14
Baseline: `bbba40140e0c26c9147af4ec728e67d99e85fa9d`
Working branch: `codex/atlaspulse-functional-upgrade` (changes are uncommitted)

## Product audit

- [x] Inventoried all application routes, shared controls, data panels, sources and responsive checks.
- [x] Recorded the initial page-by-page findings and implementation plan in [docs/qa/product-audit.md](docs/qa/product-audit.md).
- [x] Updated the per-page interaction inventory and verified/unavailable states in [docs/qa/interaction-audit.md](docs/qa/interaction-audit.md).

## Implemented

- [x] Live Open-Meteo weather forecasts and explicit place search.
- [x] Live Frankfurter reference rates, conversion, table and history series.
- [x] Live GDELT Context news search with topic, time, country and domain query filters.
- [x] Live USGS earthquake catalogue with time and magnitude queries, place filtering, sorting, statistics, chart and map layer.
- [x] Live NASA APOD lookup by date with credit and source link.
- [x] Real provider response validation, abort and timeout handling, one bounded retry, provider throttling where required, bounded in-memory caching and visibly stale fallback.
- [x] Local saved-location search, geocoding, add/edit/select/default/remove and persistence in this browser.
- [x] Personal dashboard widget visibility/order, reset and persistence.
- [x] Theme, temperature and distance units, widget status labels, reduced-animation setting, reset confirmation and preference persistence.
- [x] Page-level loading, empty, error, retry and source/freshness presentation for connected data.
- [x] Country, air-quality and assistant pages identify their unavailable integrations without showing sample data or dead search controls.

## Verification

Final results are recorded in [TESTING.md](TESTING.md) after the final check run. Checks required for this branch:

- [ ] TypeScript check.
- [ ] ESLint.
- [ ] Unit/component tests.
- [ ] Production build.
- [ ] Playwright route, interaction and 375/768/1024/1440 px overflow checks.
- [ ] Public provider availability and response-shape smoke probes.
- [ ] Provider failure, retry and stale-data behavior.

## Remaining work before a production release

- [ ] Add a secure server runtime and server-side routes for credentials; no backend or deployment target is configured in this repository.
- [ ] Configure REST Countries v5 and OpenAQ keys through server secrets; then implement and test country and air-quality data.
- [ ] Add a server-side model provider and grounded retrieval before enabling assistant responses.
- [ ] Review current license, attribution, quota and terms for each provider; Open-Meteo free service is non-commercial only.
- [ ] Run a dedicated accessibility/contrast audit and browser cross-engine checks.
- [ ] Configure authentication, durable data/cache, account ownership, deployment and production monitoring if those are in scope.
- [ ] Obtain legal review for the AtlasPulse name and any production terms.

No credentials were added to the frontend or repository. No commit, push or deployment was made.
