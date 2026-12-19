# Known Limitations

Updated 2026-12-17. This is a functional frontend prototype with an optional server runtime. It is not a production service, and no deployment exists yet.

## Features that need credentials or server configuration

- **Countries:** the live explorer uses a pinned public REST Countries dataset snapshot (`countriesV3.1.json`, 250 profiles, ODbL 1.0) loaded via jsDelivr with a raw GitHub fallback, so no key is needed. Population and other figures are a snapshot and can lag current estimates; the UI labels them as a snapshot. The optional REST Countries v5 server route (`VITE_COUNTRIES_ENDPOINT` + `RESTCOUNTRIES_API_KEY`) is implemented but was not tested with a real key. Demo Mode shows labelled sample profiles.
- **Air quality:** the live view uses Open-Meteo Air Quality (CAMS global model), which is a **modeled estimate, not a ground-station measurement**, and says so on every reading. OpenAQ v3 ground-station measurements are optional and require a server-side `X-API-Key` (`OPENAQ_API_KEY`) plus `VITE_AIR_STATIONS_ENDPOINT=/api/air`; without them the station panel shows setup instructions. The worker `/api/air` route is implemented and unit-tested with a fake upstream, but was not tested with a real key. In Demo Mode the page shows labelled sample readings.
- **AtlasPulse Intelligence:** without `VITE_INTELLIGENCE_ENDPOINT` the assistant and Daily Briefing run in Demo Mode from the built-in dataset and call no model. The live backend is the Python service in `services/intelligence/`; the Node worker proxies to it when `INTELLIGENCE_SERVICE_URL` is set. Both were tested with injected fake transports, but no real model was called, the live model path was not tested with credentials, and the Python service is not deployed to a public host.
- **Accounts and sync:** saved places, preferences, recent searches and dashboard layout are local to this browser. There is no sign-in, database or cross-device persistence.
- **Shared cache and throttling:** provider responses and GDELT spacing are held in tab memory. Multiple tabs or devices are not coordinated.

## Hosting

- No deployment was made during the audit and no hosting account is connected in this workspace.
- **Public Vercel deployment:** `https://atlas-pulse-umber.vercel.app` is the repository homepage URL. On 2026-12-17 it returned `302` to `vercel.com/sso-api` and an unauthenticated browser landed on the Vercel login page. The project's Deployment Protection is set to protect production; it must be changed to **Standard Protection** (or turned off) in the Vercel dashboard to make the portfolio demo public while keeping previews protected. No Vercel credentials exist in this workspace to change it.
- The approved location, air, country, migration, script, clock and doc changes are committed on `main` and pushed to GitHub. Check `DEPLOYMENT.md` for the current Vercel rebuild and protection status.
- The intended worker runtime is the Cloudflare Worker style runtime in `server/worker.mjs`. Its route, proxy and fallback logic was checked locally with a fake static-assets binding and `node --test`, and the proxy was checked against a real local Python service. It was not run on a real host.
- Static fallback files are present: `public/_redirects` (built to `dist/_redirects`), `netlify.toml` and `vercel.json`. None was tested on a real Netlify, Cloudflare Pages or Vercel deployment. A local Vite server proves nothing about hosting fallback behaviour.
- The Python intelligence service was tested on localhost only; no public Python host is configured.
- Unknown API routes return a JSON 404 in the worker and in the fallback files. `/api/health`, `/api/countries`, `/api/air`, `/api/intelligence` and `/api/briefing` exist only in the worker (and Python for intelligence), not in the static-only fallbacks.

## Local environment and provider limits

- `api.gdeltproject.org` did not resolve on the audit machine on 2026-12-17. Browser checks use a GDELT fixture route. The GDELT client is implemented and returned 200 in earlier probes, but live GDELT loading could not be re-verified here.
- The public data sources and OpenStreetMap tiles are external services; uptime, schemas, CORS, quotas and policies can change. Today's NASA APOD entry returned 404 before publication during the audit; the app shows a provider error with retry in that case.
- Provider results are cached only in memory. An expired cached response may be shown only with a visible stale label/warning; a browser restart removes the cache.
- Public data calls are made by the browser in live mode. No server proxy, durable cache, telemetry or service-level monitoring is configured.
- Open-Meteo's free service is non-commercial. Obtain a paid plan for commercial use and retain required attribution.
- Frankfurter/ECB, GDELT and OpenAQ source data, NASA APOD media and map tiles may have reuse conditions. Check source-specific licensing and terms before redistribution or commercial release. The prototype does not grant those rights.
- USGS pages and linked media may contain third-party material even though much USGS-authored data is public domain.
- News results link to publisher pages; GDELT does not supply full article text.
- Earthquake data is limited to the USGS query and a maximum of 500 records. Map earthquakes default to magnitude 4.5+ over the past 24 hours.
- OSM tiles are requested from the public tile server. It has usage restrictions and no uptime guarantee; configure a suitable provider for production.

## Release readiness

- Add credentials through server secrets before enabling OpenAQ station measurements, the optional REST Countries v5 server route and live AI answers; never expose keys in browser code.
- Deploy the worker or a static fallback to a real host and verify app routes, unknown API JSON 404s and headers there.
- Verify current provider terms, rate limits, attribution and commercial rights immediately before release.
- Perform a dedicated screen-reader/keyboard review, automated contrast testing and cross-browser testing. The browser suite checks viewport widths and key keyboard flows only.
- Configure abuse protection, privacy/retention policy and operational monitoring if required.
- Review the AtlasPulse name and domain with qualified counsel; the project has not cleared a trademark.
