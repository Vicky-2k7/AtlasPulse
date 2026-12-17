import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { handleApi } from './worker.mjs';

const jsonRequest = (path, init = {}) => new Request(`https://app.test${path}`, init);

function fakeAssets() {
  return {
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === '/' || path === '/index.html') {
        return new Response('<html>index</html>', { status: 200, headers: { 'content-type': 'text/html' } });
      }
      if (path === '/app.js') return new Response('js', { status: 200 });
      return new Response('not found', { status: 404 });
    },
  };
}

test('health lists providers and reports unconfigured services without secrets', async () => {
  const response = await handleApi(jsonRequest('/api/health'), {});
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  const body = await response.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.providers.restCountries.status, 'not_configured');
  assert.equal(body.providers.openaq.status, 'not_configured');
  assert.equal(body.providers.intelligence.status, 'not_configured');
  assert.equal(body.providers.intelligence.mode, 'python-service');
  assert.ok(!JSON.stringify(body).includes('KEY='));
});

test('health reports intelligence configured when a Python service URL is set', async () => {
  const response = await handleApi(jsonRequest('/api/health'), { INTELLIGENCE_SERVICE_URL: 'https://intel.example' });
  const body = await response.json();
  assert.equal(body.providers.intelligence.status, 'configured');
});

test('unknown API routes return JSON 404', async () => {
  const response = await handleApi(jsonRequest('/api/does-not-exist'), {});
  assert.equal(response.status, 404);
  assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  assert.equal((await response.json()).error, 'NOT_FOUND');
});

test('credential-dependent routes return safe errors without keys', async () => {
  const countries = await handleApi(jsonRequest('/api/countries'), {});
  assert.equal(countries.status, 503);
  assert.equal((await countries.json()).error, 'NOT_CONFIGURED');

  const air = await handleApi(jsonRequest('/api/air?lat=500&lon=0'), {});
  assert.equal(air.status, 400);

  const unmocked = await handleApi(jsonRequest('/api/air?lat=10&lon=20'), {});
  assert.equal(unmocked.status, 503);

  const wrongMethod = await handleApi(jsonRequest('/api/countries', { method: 'POST' }), {});
  assert.equal(wrongMethod.status, 405);
});

test('intelligence returns 503 without a Python service URL', async () => {
  const response = await handleApi(jsonRequest('/api/intelligence', { method: 'POST', body: '{"question":"Hi there"}' }), {});
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error, 'NOT_CONFIGURED');
  assert.match(body.message, /INTELLIGENCE_SERVICE_URL/);
});

test('intelligence rejects wrong methods before configuration lookup', async () => {
  const response = await handleApi(jsonRequest('/api/intelligence', { method: 'GET' }), {});
  assert.equal(response.status, 405);
  assert.equal((await response.json()).error, 'METHOD_NOT_ALLOWED');
});

test('intelligence proxies JSON to the Python service and preserves status', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify({ mode: 'live', summary: 'Grounded answer' }), { status: 200 });
  };
  const response = await handleApi(
    jsonRequest('/api/intelligence', { method: 'POST', body: '{"question":"What changed?"}' }),
    { INTELLIGENCE_SERVICE_URL: 'https://intel.example/' },
    fetchImpl,
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).mode, 'live');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://intel.example/api/intelligence');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.body, '{"question":"What changed?"}');
  assert.equal(calls[0].options.headers['Content-Type'], 'application/json');
});

test('briefing route forwards to the Python briefing path', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    return new Response(JSON.stringify({ error: 'BAD_REQUEST', message: 'Bad input.' }), { status: 400 });
  };
  const response = await handleApi(
    jsonRequest('/api/briefing', { method: 'POST', body: '{}' }),
    { INTELLIGENCE_SERVICE_URL: 'https://intel.example' },
    fetchImpl,
  );
  assert.equal(response.status, 400);
  assert.deepEqual(calls, ['https://intel.example/api/briefing']);
  assert.equal((await response.json()).error, 'BAD_REQUEST');
});

test('intelligence rejects empty or oversized bodies', async () => {
  const empty = await handleApi(
    jsonRequest('/api/intelligence', { method: 'POST', body: '' }),
    { INTELLIGENCE_SERVICE_URL: 'https://intel.example' },
  );
  assert.equal(empty.status, 400);

  const oversized = await handleApi(
    jsonRequest('/api/intelligence', { method: 'POST', body: 'x'.repeat(16_500) }),
    { INTELLIGENCE_SERVICE_URL: 'https://intel.example' },
  );
  assert.equal(oversized.status, 413);
});

test('intelligence returns 502 when the Python service fails or returns invalid JSON', async () => {
  const rejected = await handleApi(
    jsonRequest('/api/intelligence', { method: 'POST', body: '{"question":"Hi there"}' }),
    { INTELLIGENCE_SERVICE_URL: 'https://intel.example' },
    async () => { throw new Error('connect failed'); },
  );
  assert.equal(rejected.status, 502);
  assert.equal((await rejected.json()).error, 'UPSTREAM_ERROR');

  const invalid = await handleApi(
    jsonRequest('/api/intelligence', { method: 'POST', body: '{"question":"Hi there"}' }),
    { INTELLIGENCE_SERVICE_URL: 'https://intel.example' },
    async () => new Response('<html>not json</html>', { status: 200 }),
  );
  assert.equal(invalid.status, 502);
  assert.equal((await invalid.json()).error, 'UPSTREAM_ERROR');
});

test('air route returns nearby stations with distance and latest PM2.5/PM10 readings', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url.includes('/locations?')) {
      return new Response(JSON.stringify({ results: [
        { id: 7, name: 'Hyderabad Central', country: { name: 'India' }, coordinates: { latitude: 17.39, longitude: 78.48 } },
      ] }), { status: 200 });
    }
    return new Response(JSON.stringify({ results: [{ locationId: 7, sensors: [
      { id: 1, parameter: { name: 'pm25', units: 'µg/m³' }, latest: { value: 33.9, datetime: { utc: '2026-12-17T08:00:00Z' } } },
      { id: 2, parameter: { name: 'pm10', units: 'µg/m³' }, latest: { value: 37.4, datetime: { utc: '2026-12-17T08:00:00Z' } } },
    ] }] }), { status: 200 });
  };
  const response = await handleApi(
    jsonRequest('/api/air?lat=17.385&lon=78.4867&radius=25000'),
    { OPENAQ_API_KEY: 'test-key', OPENAQ_BASE_URL: 'https://openaq.example/v3' },
    fetchImpl,
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.meta.kind, 'ground-station-measurements');
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].name, 'Hyderabad Central');
  assert.equal(body.data[0].pm25, 33.9);
  assert.equal(body.data[0].pm10, 37.4);
  assert.equal(body.data[0].measuredAt, '2026-12-17T08:00:00Z');
  assert.ok(body.data[0].distanceKm < 1);
  assert.equal(calls[0].options.headers['X-API-Key'], 'test-key');
});

test('worker serves assets, SPA fallback and JSON API 404s', async () => {
  const env = { ASSETS: fakeAssets() };

  const dashboard = await worker.fetch(jsonRequest('/dashboard'), env);
  assert.equal(dashboard.status, 200);
  assert.match(await dashboard.text(), /index/);

  const asset = await worker.fetch(jsonRequest('/app.js'), env);
  assert.equal(asset.status, 200);
  assert.equal(await asset.text(), 'js');

  const missingFile = await worker.fetch(jsonRequest('/missing.png'), env);
  assert.equal(missingFile.status, 404);

  const api404 = await worker.fetch(jsonRequest('/api/nope'), env);
  assert.equal(api404.status, 404);
  assert.equal((await api404.json()).error, 'NOT_FOUND');

  const noAssets = await worker.fetch(jsonRequest('/dashboard'), {});
  assert.equal(noAssets.status, 500);
  assert.equal((await noAssets.json()).error, 'NOT_CONFIGURED');

  const apiWithoutAssets = await worker.fetch(jsonRequest('/api/health'), {});
  assert.equal(apiWithoutAssets.status, 200);
});
