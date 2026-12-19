/**
 * AtlasPulse optional server runtime (Cloudflare Worker style, no dependencies).
 *
 * It does three jobs:
 *   1. Serves the built SPA from ASSETS and falls back to index.html for
 *      client-side routes. Missing /api/* routes always return JSON 404s.
 *   2. Exposes secure server routes for credentialed providers
 *      (REST Countries v5 and OpenAQ v3). Keys are read from env only.
 *   3. Proxies /api/intelligence and /api/briefing to the Python
 *      AtlasPulse Intelligence service (services/intelligence), which owns
 *      the model call and fact grounding. Without INTELLIGENCE_SERVICE_URL it
 *      returns 503 NOT_CONFIGURED and the browser stays in Demo Mode.
 *
 * No key is ever returned in a response or written to a log.
 */

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function isHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

async function fetchJson(url, options = {}, fetchImpl = fetch) {
  const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
  const response = await fetchImpl(url, { ...options, signal });
  if (!response.ok) throw new Error(`upstream HTTP ${response.status}`);
  return response.json();
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parameterName(parameter) {
  const name = typeof parameter?.name === 'string' ? parameter.name.toLowerCase() : '';
  return name === 'pm2.5' ? 'pm25' : name;
}

function distanceKm(originLat, originLon, location) {
  const lat = Number(location?.coordinates?.latitude);
  const lon = Number(location?.coordinates?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return Number(haversineKm(originLat, originLon, lat, lon).toFixed(1));
}

function extractLatestReadings(payload) {
  const results = Array.isArray(payload?.results) ? payload.results : [];
  let pm25 = null;
  let pm10 = null;
  let measuredAt = null;
  for (const result of results) {
    const sensors = Array.isArray(result?.sensors) ? result.sensors : [];
    for (const sensor of sensors) {
      const name = parameterName(sensor?.parameter);
      const value = Number(sensor?.latest?.value);
      if ((name !== 'pm25' && name !== 'pm10') || !Number.isFinite(value)) continue;
      const stamp = sensor?.latest?.datetime?.utc || sensor?.latest?.datetime?.local || null;
      if (typeof stamp === 'string' && (!measuredAt || stamp > measuredAt)) measuredAt = stamp;
      if (name === 'pm25' && pm25 === null) pm25 = value;
      if (name === 'pm10' && pm10 === null) pm10 = value;
    }
  }
  return { pm25, pm10, measuredAt };
}

export function healthReport(env) {
  const intelligenceConfigured = isHttpUrl(env.INTELLIGENCE_SERVICE_URL);
  return {
    status: 'ok',
    providers: {
      openMeteo: { mode: 'public', status: 'ok' },
      openMeteoAir: { mode: 'public', status: 'ok' },
      countriesDataset: { mode: 'public', status: 'ok' },
      gdelt: { mode: 'public', status: 'ok' },
      frankfurter: { mode: 'public', status: 'ok' },
      usgs: { mode: 'public', status: 'ok' },
      nasaApod: { mode: 'public', status: 'ok' },
      restCountries: { mode: 'server-key', status: env.RESTCOUNTRIES_API_KEY ? 'configured' : 'not_configured' },
      openaq: { mode: 'server-key', status: env.OPENAQ_API_KEY ? 'configured' : 'not_configured' },
      intelligence: {
        mode: 'python-service',
        status: intelligenceConfigured ? 'configured' : 'not_configured',
      },
    },
  };
}

async function handleCountries(request, env) {
  if (request.method !== 'GET') return json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' }, 405);
  if (!env.RESTCOUNTRIES_API_KEY) {
    return json(
      { error: 'NOT_CONFIGURED', message: 'REST Countries v5 needs RESTCOUNTRIES_API_KEY on the server.' },
      503,
    );
  }
  const base = (env.RESTCOUNTRIES_BASE_URL || 'https://restcountries.com/v5').replace(/\/$/, '');
  const fields = 'name,capital,region,subregion,population,area,languages,currencies,borders,timezones,cca2,cca3,flags';
  try {
    const payload = await fetchJson(`${base}/all?fields=${encodeURIComponent(fields)}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${env.RESTCOUNTRIES_API_KEY}` },
    });
    const query = (new URL(request.url).searchParams.get('q') || '').trim().toLowerCase();
    const list = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
    const filtered = query
      ? list.filter((country) => {
          const name = country?.name;
          const common = typeof name === 'string' ? name : name?.common || name?.official || '';
          return common.toLowerCase().includes(query);
        })
      : list;
    return json({
      data: filtered,
      meta: { provider: 'REST Countries v5', fetchedAt: new Date().toISOString(), count: filtered.length },
    });
  } catch {
    return json({ error: 'UPSTREAM_ERROR', message: 'REST Countries did not answer. No cached or sample data is substituted.' }, 502);
  }
}

async function handleAir(request, env, fetchImpl = fetch) {
  if (request.method !== 'GET') return json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' }, 405);
  const params = new URL(request.url).searchParams;
  const latitude = Number(params.get('lat'));
  const longitude = Number(params.get('lon'));
  const radius = Math.min(100_000, Math.max(1000, Number(params.get('radius')) || 25_000));
  if (
    !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
    !Number.isFinite(longitude) || longitude < -180 || longitude > 180
  ) {
    return json({ error: 'BAD_REQUEST', message: 'Provide lat and lon in valid ranges.' }, 400);
  }
  if (!env.OPENAQ_API_KEY) {
    return json({ error: 'NOT_CONFIGURED', message: 'OpenAQ v3 needs OPENAQ_API_KEY on the server.' }, 503);
  }
  const base = (env.OPENAQ_BASE_URL || 'https://api.openaq.org/v3').replace(/\/$/, '');
  const headers = { Accept: 'application/json', 'X-API-Key': env.OPENAQ_API_KEY };
  try {
    const payload = await fetchJson(
      `${base}/locations?coordinates=${latitude},${longitude}&radius=${radius}&limit=8`,
      { headers },
      fetchImpl,
    );
    const locations = (Array.isArray(payload?.results) ? payload.results : []).slice(0, 8);
    const stations = await Promise.all(locations.map(async (location) => {
      let readings = { pm25: null, pm10: null, measuredAt: null };
      try {
        const latest = await fetchJson(`${base}/locations/${location.id}/latest`, { headers }, fetchImpl);
        readings = extractLatestReadings(latest);
      } catch {
        // A station without a latest reading is still listed with blank values.
      }
      const lat = Number(location?.coordinates?.latitude);
      const lon = Number(location?.coordinates?.longitude);
      return {
        id: String(location?.id ?? ''),
        name: typeof location?.name === 'string' ? location.name : `Station ${location?.id ?? 'unknown'}`,
        country: typeof location?.country === 'string' ? location.country : (location?.country?.name ?? ''),
        latitude: Number.isFinite(lat) ? lat : null,
        longitude: Number.isFinite(lon) ? lon : null,
        distanceKm: distanceKm(latitude, longitude, location),
        ...readings,
      };
    }));
    stations.sort((left, right) => (left.distanceKm ?? Infinity) - (right.distanceKm ?? Infinity));
    return json({
      data: stations,
      meta: {
        provider: 'OpenAQ v3',
        fetchedAt: new Date().toISOString(),
        radiusMetres: radius,
        unit: 'µg/m³',
        kind: 'ground-station-measurements',
        count: stations.length,
      },
    });
  } catch {
    return json({ error: 'UPSTREAM_ERROR', message: 'OpenAQ did not answer. No cached or sample data is substituted.' }, 502);
  }
}

async function handleIntelligence(request, env, fetchImpl = fetch) {
  if (request.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' }, 405);
  const serviceUrl = env.INTELLIGENCE_SERVICE_URL;
  if (!isHttpUrl(serviceUrl)) {
    return json(
      {
        error: 'NOT_CONFIGURED',
        message:
          'The Python AtlasPulse Intelligence service is not configured. Set INTELLIGENCE_SERVICE_URL to the service origin (see services/intelligence/README.md). The browser uses AtlasPulse Intelligence Demo Mode until then.',
      },
      503,
    );
  }

  let body;
  try {
    body = await request.text();
  } catch {
    return json({ error: 'BAD_REQUEST', message: 'Send a JSON body.' }, 400);
  }
  if (!body) return json({ error: 'BAD_REQUEST', message: 'Send a JSON body.' }, 400);
  if (body.length > 16_384) return json({ error: 'PAYLOAD_TOO_LARGE', message: 'The request body is too large.' }, 413);

  const path = new URL(request.url).pathname === '/api/briefing' ? '/api/briefing' : '/api/intelligence';
  const target = `${serviceUrl.replace(/\/$/, '')}${path}`;
  const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(30_000) : undefined;

  let upstream;
  try {
    upstream = await fetchImpl(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body,
      signal,
    });
  } catch {
    return json(
      { error: 'UPSTREAM_ERROR', message: 'The Python intelligence service could not be reached. Please retry.' },
      502,
    );
  }

  let payload;
  try {
    payload = await upstream.json();
  } catch {
    return json(
      { error: 'UPSTREAM_ERROR', message: 'The Python intelligence service returned an invalid response.' },
      502,
    );
  }
  return json(payload, upstream.status);
}

export async function handleApi(request, env, fetchImpl = fetch) {
  const path = new URL(request.url).pathname;
  if (path === '/api/health') {
    if (request.method !== 'GET') return json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' }, 405);
    return json(healthReport(env));
  }
  if (path === '/api/countries') return handleCountries(request, env);
  if (path === '/api/air') return handleAir(request, env, fetchImpl);
  if (path === '/api/intelligence' || path === '/api/briefing') {
    return handleIntelligence(request, env, fetchImpl);
  }
  return json({ error: 'NOT_FOUND', message: 'Unknown API route. Check the path and method.' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);
    if (!env || !env.ASSETS) {
      return json({ error: 'NOT_CONFIGURED', message: 'The ASSETS binding is not configured. Serve the dist/ folder as static files instead.' }, 500);
    }
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return asset;
    const lastSegment = url.pathname.split('/').pop() || '';
    if (lastSegment.includes('.')) return asset;
    const indexRequest = new Request(new URL('/', url).toString(), {
      method: 'GET',
      headers: request.headers,
    });
    const index = await env.ASSETS.fetch(indexRequest);
    return index.ok ? index : asset;
  },
};
