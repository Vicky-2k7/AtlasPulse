# Known Limitations

Updated 2026-12-14. This is a functional frontend prototype; it is not a production service.

## Features that require backend work

- **Countries:** REST Countries v5 requires a key. No secure server route or credential is configured, so country search and profiles are unavailable.
- **Air quality:** OpenAQ requires an `X-API-Key`. No server route or credential is configured; the page does not show air readings.
- **Assistant:** no model is configured. Prompts stay in the current page session and are not sent to an AI service.
- **Accounts and sync:** saved places, preferences, recent searches and dashboard layout are local to this browser. There is no sign-in, database or cross-device persistence.
- **Shared cache and throttling:** provider responses and GDELT spacing are held in tab memory. Multiple tabs or devices are not coordinated.

## Provider and data limits

- The five public data sources and OpenStreetMap tiles are external services; uptime, schemas, CORS, quotas and policies can change.
- Provider results are cached only in memory. An expired cached response may be shown only with a visible stale label/warning; a browser restart removes the cache.
- Public data calls are made by the browser. No server proxy, durable cache, telemetry or service-level monitoring is configured.
- Open-Meteo's free service is non-commercial. Obtain a paid plan for commercial use and retain required attribution.
- Frankfurter/ECB, GDELT and OpenAQ source data, NASA APOD media and map tiles may have reuse conditions. Check source-specific licensing/terms before redistribution or commercial release. The prototype does not grant those rights.
- USGS pages and linked media may contain third-party material even though much USGS-authored data is public domain.
- News results link to publisher pages; GDELT does not supply full article text.
- Earthquake data is limited to the USGS query and a maximum of 500 records. Map earthquakes default to magnitude 4.5+ over the past 24 hours.
- OSM tiles are requested from the public tile server. It has usage restrictions and no uptime guarantee; configure a suitable provider for production.

## Release readiness

- Add server routes and secret storage before configuring credentialed services; never expose their keys in browser code.
- Verify current provider terms, rate limits, attribution and commercial rights immediately before release.
- Perform a dedicated screen-reader/keyboard review, automated contrast testing and cross-browser testing.
- Configure backend abuse protection, privacy/retention policy, operational monitoring and production deployment if required.
- Review the AtlasPulse name and domain with qualified counsel; the project has not cleared a trademark.
