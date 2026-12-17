/**
 * AtlasPulse optional server runtime (Cloudflare Worker style, no dependencies).
 *
 * It does three jobs:
 *   1. Serves the built SPA from ASSETS and falls back to index.html for
 *      client-side routes. Missing /api/* routes always return JSON 404s.
 *   2. Exposes secure server routes for credentialed providers
 *      (REST Countries v5 and OpenAQ v3). Keys are read from env only.
 *   3. Exposes /api/intelligence and /api/briefing for a grounded
 *      OpenAI-compatible model when one is configured. Without configuration
 *      it returns 503 NOT_CONFIGURED and the browser stays in Demo Mode.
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

async function fetchJson(url, options = {}) {
  const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
  const response = await fetch(url, { ...options, signal });
  if (!response.ok) throw new Error(`upstream HTTP ${response.status}`);
  return response.json();
}

export function healthReport(env) {
  return {
    status: 'ok',
    providers: {
      openMeteo: { mode: 'public', status: 'ok' },
      gdelt: { mode: 'public', status: 'ok' },
      frankfurter: { mode: 'public', status: 'ok' },
      usgs: { mode: 'public', status: 'ok' },
      nasaApod: { mode: 'public', status: 'ok' },
      restCountries: { mode: 'server-key', status: env.RESTCOUNTRIES_API_KEY ? 'configured' : 'not_configured' },
      openaq: { mode: 'server-key', status: env.OPENAQ_API_KEY ? 'configured' : 'not_configured' },
      intelligence: {
        mode: 'server-key',
        status: env.INTELLIGENCE_API_URL && env.INTELLIGENCE_API_KEY && env.INTELLIGENCE_MODEL ? 'configured' : 'not_configured',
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

async function handleAir(request, env) {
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
  try {
    const payload = await fetchJson(
      `${base}/locations?coordinates=${latitude},${longitude}&radius=${radius}&limit=10`,
      { headers: { Accept: 'application/json', 'X-API-Key': env.OPENAQ_API_KEY } },
    );
    return json({
      data: payload?.results ?? [],
      meta: { provider: 'OpenAQ v3', fetchedAt: new Date().toISOString(), radiusMetres: radius },
    });
  } catch {
    return json({ error: 'UPSTREAM_ERROR', message: 'OpenAQ did not answer. No cached or sample data is substituted.' }, 502);
  }
}

async function collectPublicFacts(env, fetchImpl = fetch) {
  const sources = [];
  const facts = [];
  const unavailable = [];

  const today = new Date().toISOString().slice(0, 10);
  const compactDate = today.slice(2).replaceAll('-', '');
  const usgsStart = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const tasks = [
    {
      id: 'news',
      label: 'Global news',
      provider: 'GDELT Context 2.0',
      url: 'https://api.gdeltproject.org/api/v2/context/context?query=world&format=json&maxrecords=5&timespan=24h',
      summarize: (data) => {
        const articles = Array.isArray(data?.articles) ? data.articles.slice(0, 4) : [];
        if (articles.length === 0) return null;
        return `Recent headlines: ${articles.map((article) => `${article.title} (${article.domain || 'source'})`).join('; ')}.`;
      },
    },
    {
      id: 'quakes',
      label: 'Earthquakes',
      provider: 'USGS',
      url: `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${encodeURIComponent(usgsStart)}&minmagnitude=4.5&limit=20&orderby=time&eventtype=earthquake`,
      summarize: (data) => {
        const features = Array.isArray(data?.features) ? data.features : [];
        if (features.length === 0) return 'No magnitude 4.5 or greater events in the last 24 hours were returned by USGS.';
        const strongest = features.reduce((best, item) => ((item?.properties?.mag ?? 0) > (best?.properties?.mag ?? 0) ? item : best), null);
        return `${features.length} magnitude 4.5+ events in the last 24 hours. Largest: magnitude ${strongest?.properties?.mag} at ${strongest?.properties?.place}.`;
      },
    },
    {
      id: 'currency',
      label: 'Reference rates',
      provider: 'Frankfurter',
      url: 'https://api.frankfurter.dev/v2/rate/EUR/USD?expand=providers',
      summarize: (data) => (typeof data?.rate === 'number' ? `Reference rate: 1 EUR = ${data.rate} USD, dated ${data.date}.` : null),
    },
    {
      id: 'space',
      label: 'Space',
      provider: 'NASA APOD',
      url: `https://science.nasa.gov/wp-json/wp/v2/apod-basic/${compactDate}`,
      summarize: (data) => {
        const entry = Array.isArray(data) ? data[0] : data;
        return entry?.title ? `NASA APOD for ${entry.date}: ${entry.title}.` : null;
      },
    },
  ];

  const results = await Promise.all(
    tasks.map(async (task) => {
      try {
        const data = await fetchJson(task.url, { headers: { Accept: 'application/json' } });
        return { task, data };
      } catch {
        return { task, data: null };
      }
    }),
  );

  for (const { task, data } of results) {
    if (data === null) {
      unavailable.push(task.label);
      continue;
    }
    const text = task.summarize(data);
    if (!text) {
      unavailable.push(task.label);
      continue;
    }
    sources.push({ id: task.id, label: task.label, provider: task.provider, detail: 'Retrieved by the AtlasPulse server', live: true });
    facts.push({ text, sourceId: task.id });
  }

  return { sources, facts, unavailable, fetchedAt: new Date().toISOString() };
}

async function handleIntelligence(request, env, fetchImpl = fetch) {
  if (request.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' }, 405);
  const apiUrl = env.INTELLIGENCE_API_URL;
  const apiKey = env.INTELLIGENCE_API_KEY;
  const model = env.INTELLIGENCE_MODEL;
  if (!apiUrl || !apiKey || !model || !isHttpUrl(apiUrl)) {
    return json(
      {
        error: 'NOT_CONFIGURED',
        message: 'No AI model is configured on the server. The browser uses AtlasPulse Intelligence Demo Mode until INTELLIGENCE_API_URL, INTELLIGENCE_API_KEY and INTELLIGENCE_MODEL are set.',
      },
      503,
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'BAD_REQUEST', message: 'Send a JSON body.' }, 400);
  }
  const isBriefing = body?.type === 'briefing';
  const question = typeof body?.question === 'string' ? body.question.trim().slice(0, 1000) : '';
  if (!isBriefing && question.length < 2) {
    return json({ error: 'BAD_REQUEST', message: 'Send a question with at least two characters.' }, 400);
  }

  const context = await collectPublicFacts(env, fetchImpl);
  const sourceIds = context.sources.map((source) => source.id);
  const system =
    'You are AtlasPulse Intelligence, a grounded data assistant. Use only the supplied facts. ' +
    'Never invent a value, date or place. Answer with JSON only. ' +
    'For a question return {"summary":string,"facts":[{"text":string,"sourceId":string}],"interpretation":string,"followUps":string[]}. ' +
    'Every fact sourceId must be one of: ' + sourceIds.join(', ') + '. ' +
    'For a briefing return {"title":string,"summary":string,"sections":[{"title":string,"body":string,"sourceId":string}]}. ' +
    'Label interpretation clearly as interpretation.';
  const userPrompt =
    (isBriefing ? 'Write a short daily briefing.' : `Question: ${question}`) +
    `\n\nGrounding facts JSON:\n${JSON.stringify({ facts: context.facts, unavailable: context.unavailable, fetchedAt: context.fetchedAt })}`;

  let payload;
  try {
    payload = await fetchJson(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
  } catch {
    return json({ error: 'UPSTREAM_ERROR', message: 'The model provider did not answer. Please retry.' }, 502);
  }

  const content = payload?.choices?.[0]?.message?.content;
  let parsed;
  try {
    parsed = typeof content === 'string' ? JSON.parse(content) : null;
  } catch {
    parsed = null;
  }
  if (!parsed || typeof parsed !== 'object') {
    return json({ error: 'INVALID_RESPONSE', message: 'The model did not return valid JSON.' }, 502);
  }

  if (isBriefing) {
    if (typeof parsed.summary !== 'string' || !Array.isArray(parsed.sections)) {
      return json({ error: 'INVALID_RESPONSE', message: 'The model returned an unexpected briefing shape.' }, 502);
    }
    return json({
      mode: 'live',
      title: typeof parsed.title === 'string' ? parsed.title : 'Daily briefing',
      summary: parsed.summary,
      sections: parsed.sections
        .filter((section) => section && typeof section.title === 'string' && typeof section.body === 'string')
        .map((section) => ({
          title: section.title,
          body: section.body,
          sourceId: sourceIds.includes(section.sourceId) ? section.sourceId : sourceIds[0] || 'platform',
        })),
      sources: context.sources,
      disclaimer: 'Generated by AtlasPulse Intelligence from retrieved platform data. Interpretation is marked separately.',
      generatedAt: Date.now(),
    });
  }

  if (typeof parsed.summary !== 'string' || !Array.isArray(parsed.facts)) {
    return json({ error: 'INVALID_RESPONSE', message: 'The model returned an unexpected answer shape.' }, 502);
  }
  const facts = parsed.facts
    .filter((fact) => fact && typeof fact.text === 'string' && sourceIds.includes(fact.sourceId))
    .map((fact) => ({ text: fact.text, sourceId: fact.sourceId }));
  return json({
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `live-${Date.now()}`,
    mode: 'live',
    summary: parsed.summary,
    facts,
    interpretation: typeof parsed.interpretation === 'string' ? parsed.interpretation : '',
    sources: context.sources,
    followUps: Array.isArray(parsed.followUps)
      ? parsed.followUps.filter((item) => typeof item === 'string').slice(0, 4)
      : [],
    disclaimer: 'Live answer from AtlasPulse Intelligence. Verified facts come from retrieved platform data; interpretation is marked separately.',
    createdAt: Date.now(),
  });
}

export async function handleApi(request, env, fetchImpl = fetch) {
  const path = new URL(request.url).pathname;
  if (path === '/api/health') {
    if (request.method !== 'GET') return json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' }, 405);
    return json(healthReport(env));
  }
  if (path === '/api/countries') return handleCountries(request, env);
  if (path === '/api/air') return handleAir(request, env);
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
