import { readEnv } from '@/lib/env';
import {
  DEMO_LABEL,
  demoAirQuality,
  demoApod,
  demoCurrencyRate,
  demoEarthquakes,
  demoNews,
  demoWeather,
  DEMO_COUNTRIES,
} from '@/features/demo/demoData';
import {
  IntelligenceError,
  type DailyBriefing,
  type IntelligenceAnswer,
  type IntelligenceFact,
  type IntelligenceSource,
} from '@/features/intelligence/types';

/**
 * AtlasPulse Intelligence service boundary.
 *
 * The UI talks only to this module. When a server endpoint is configured
 * (VITE_INTELLIGENCE_ENDPOINT), requests go to that server, which owns the
 * model selection and credentials. When no endpoint is configured, the
 * deterministic demo engine answers and says so clearly. No API key is ever
 * read or stored in the browser.
 */

const ENDPOINT = readEnv('VITE_INTELLIGENCE_ENDPOINT', '');

export function intelligenceMode(): 'demo' | 'live' {
  return ENDPOINT ? 'live' : 'demo';
}

export const INTELLIGENCE_SOURCES: readonly IntelligenceSource[] = [
  { id: 'news', label: 'Global news', provider: 'GDELT Context 2.0', detail: 'Headlines and matched sentences', live: true },
  { id: 'weather', label: 'Weather', provider: 'Open-Meteo', detail: 'Current conditions and forecasts', live: true },
  { id: 'quakes', label: 'Earthquakes', provider: 'USGS', detail: 'Recent seismic events', live: true },
  { id: 'currency', label: 'Reference rates', provider: 'Frankfurter', detail: 'Daily blended official rates', live: true },
  { id: 'countries', label: 'Country profiles', provider: 'REST Countries dataset', detail: 'Public dataset via jsDelivr; server v5 key optional', live: true },
  { id: 'air', label: 'Air quality', provider: 'Open-Meteo Air Quality', detail: 'Modeled CAMS estimate; OpenAQ stations need a server key', live: true },
  { id: 'space', label: 'Space', provider: 'NASA APOD', detail: 'Astronomy picture of the day', live: true },
];

const SOURCE_BY_ID = new Map(INTELLIGENCE_SOURCES.map((source) => [source.id, source]));

function source(id: string): IntelligenceSource {
  return (
    SOURCE_BY_ID.get(id) ?? {
      id,
      label: id,
      provider: 'AtlasPulse',
      detail: 'Platform dataset',
      live: false,
    }
  );
}

function uniqueSources(ids: readonly string[]): IntelligenceSource[] {
  return [...new Set(ids)].map(source);
}

const DEMO_DISCLAIMER =
  'Demonstration answer from AtlasPulse Intelligence Demo Mode. It uses the built-in demo dataset, not live provider data, and no AI model was called.';

function demoAnswer(question: string): IntelligenceAnswer {
  const text = question.toLowerCase();
  const topics: string[] = [];
  if (/earthquake|quake|seismic|magnitude|tremor/.test(text)) topics.push('quakes');
  if (/weather|temperature|forecast|rain|wind|humidity/.test(text)) topics.push('weather');
  if (/currency|exchange|rate|dollar|euro|rupee|yen|convert|money/.test(text)) topics.push('currency');
  if (/news|headline|world|global/.test(text)) topics.push('news');
  if (/country|countries|population|capital|india|japan|britain|uk|usa|america/.test(text)) topics.push('countries');
  if (/air|pollution|pm2|pm10/.test(text)) topics.push('air');
  if (/space|nasa|apod|astronomy|star|planet|nebula/.test(text)) topics.push('space');
  if (/briefing|summary|summarise|summarize|overview|picture|today|change/.test(text)) topics.push('briefing');

  const selected = topics.length === 0 || topics.length > 1 || topics.includes('briefing')
    ? ['news', 'weather', 'quakes', 'currency', 'countries', 'air', 'space']
    : topics;

  const facts: IntelligenceFact[] = [];
  const followUps: string[] = [];

  if (selected.includes('news')) {
    const articles = demoNews();
    facts.push({ text: `Demo feed: ${articles.length} sample headlines are stored. Top sample headline: “${articles[0]?.title ?? 'none'}”.`, sourceId: 'news' });
    followUps.push('What are the top three demo headlines?');
  }
  if (selected.includes('weather')) {
    const hyderabad = demoWeather(17.385, 78.4867);
    const london = demoWeather(51.5072, -0.1276);
    const tokyo = demoWeather(35.6762, 139.6503);
    facts.push({
      text: `Demo weather now: Hyderabad ${hyderabad.current.temperature_2m} °C, London ${london.current.temperature_2m} °C, Tokyo ${tokyo.current.temperature_2m} °C.`,
      sourceId: 'weather',
    });
    followUps.push('Compare the demo forecast for Hyderabad and London.');
  }
  if (selected.includes('quakes')) {
    const events = demoEarthquakes('24h', 4.5);
    const strongest = [...events].sort((left, right) => right.magnitude - left.magnitude)[0];
    facts.push({
      text: `Demo catalogue: ${events.length} sample events at magnitude 4.5 or above in the last 24 hours.`,
      sourceId: 'quakes',
    });
    if (strongest) {
      facts.push({
        text: `Largest sample event: magnitude ${strongest.magnitude.toFixed(1)} at ${strongest.place}, depth ${strongest.depthKm.toFixed(1)} km.`,
        sourceId: 'quakes',
      });
    }
    followUps.push('List all demo earthquakes by magnitude.');
  }
  if (selected.includes('currency')) {
    const eurUsd = demoCurrencyRate('EUR', 'USD');
    const usdInr = demoCurrencyRate('USD', 'INR');
    facts.push({
      text: `Demo reference rates: 1 EUR = ${eurUsd.rate.toFixed(4)} USD and 1 USD = ${usdInr.rate.toFixed(2)} INR (sample rates, not market quotes).`,
      sourceId: 'currency',
    });
    followUps.push('Convert 100 EUR to USD with the demo rate.');
  }
  if (selected.includes('countries')) {
    const top = DEMO_COUNTRIES.slice(0, 3);
    facts.push({
      text: `Demo country profiles: ${top.map((country) => `${country.name} (capital ${country.capital}, population ${country.population.toLocaleString('en')})`).join('; ')}.`,
      sourceId: 'countries',
    });
    followUps.push('Compare the demo country profiles for India and Japan.');
  }
  if (selected.includes('air')) {
    const air = demoAirQuality(17.385, 78.4867);
    facts.push({
      text: `Demo air reading near Hyderabad: PM2.5 ${air.pm25} µg/m³ and PM10 ${air.pm10} µg/m³ at ${air.station}.`,
      sourceId: 'air',
    });
    followUps.push('Explain what the demo PM2.5 value means.');
  }
  if (selected.includes('space')) {
    const apod = demoApod();
    facts.push({
      text: `Demo space entry: “${apod.title}” dated ${apod.date}. This is a local sample illustration, not a live NASA entry.`,
      sourceId: 'space',
    });
    followUps.push('Show the demo space entry details.');
  }

  const interpretation =
    selected.length > 1
      ? 'Interpretation (not a verified fact): the demo dataset shows a calm global picture with light seismic activity, mixed sky conditions and steady reference rates. Treat this as a demonstration of the interface, not as a real-world assessment.'
      : `Interpretation (not a verified fact): this demonstration response shows how AtlasPulse Intelligence presents a ${source(selected[0] ?? 'news').label.toLowerCase()} answer with facts, sources and follow-up questions.`;
  if (selected.length > 1) followUps.unshift('Give me the daily briefing.');

  const summary =
    selected.length > 1
      ? `Demonstration summary of the built-in AtlasPulse demo dataset across ${selected.length} connected areas. This is sample content, not live data.`
      : `Demonstration answer for ${source(selected[0] ?? 'news').label.toLowerCase()}, built from the AtlasPulse demo dataset. This is sample content, not live data.`;

  return {
    id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mode: 'demo',
    summary,
    facts,
    interpretation,
    sources: uniqueSources([...selected, ...facts.map((fact) => fact.sourceId)]),
    followUps: [...new Set(followUps)].slice(0, 4),
    disclaimer: DEMO_DISCLAIMER,
    createdAt: Date.now(),
  };
}

function demoBriefing(): DailyBriefing {
  const news = demoNews();
  const weather = demoWeather(17.385, 78.4867);
  const events = demoEarthquakes('24h', 4.5);
  const strongest = [...events].sort((left, right) => right.magnitude - left.magnitude)[0];
  const eurUsd = demoCurrencyRate('EUR', 'USD');
  const air = demoAirQuality(17.385, 78.4867);
  const apod = demoApod();

  return {
    mode: 'demo',
    title: 'Daily briefing (demonstration)',
    summary:
      'A demonstration briefing assembled from the built-in AtlasPulse demo dataset. No AI model was called and none of these values are live.',
    sections: [
      { title: 'News', body: `${news.length} sample headlines are stored. Top item: “${news[0]?.title ?? 'none'}”.`, sourceId: 'news' },
      { title: 'Weather', body: `Demo conditions: Hyderabad ${weather.current.temperature_2m} °C, London ${demoWeather(51.5072, -0.1276).current.temperature_2m} °C.`, sourceId: 'weather' },
      { title: 'Earthquakes', body: `${events.length} sample events at magnitude 4.5 or above. Largest: ${strongest ? `magnitude ${strongest.magnitude.toFixed(1)} at ${strongest.place}` : 'none'}.`, sourceId: 'quakes' },
      { title: 'Reference rates', body: `Sample rate: 1 EUR = ${eurUsd.rate.toFixed(4)} USD. Daily reference data, not market quotes.`, sourceId: 'currency' },
      { title: 'Air quality', body: `Demo station reading: PM2.5 ${air.pm25} µg/m³, PM10 ${air.pm10} µg/m³ near Hyderabad.`, sourceId: 'air' },
      { title: 'Space', body: `Demo entry: “${apod.title}” dated ${apod.date}.`, sourceId: 'space' },
    ],
    sources: uniqueSources(['news', 'weather', 'quakes', 'currency', 'air', 'space']),
    disclaimer: `${DEMO_LABEL}. ${DEMO_DISCLAIMER}`,
    generatedAt: Date.now(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseLiveAnswer(value: unknown): IntelligenceAnswer {
  if (
    !isRecord(value) ||
    typeof value.summary !== 'string' ||
    typeof value.interpretation !== 'string' ||
    !Array.isArray(value.facts) ||
    !Array.isArray(value.sources)
  ) {
    throw new IntelligenceError('The intelligence service returned an unexpected response.');
  }
  const facts: IntelligenceFact[] = value.facts.flatMap((fact): IntelligenceFact[] => {
    if (!isRecord(fact) || typeof fact.text !== 'string' || typeof fact.sourceId !== 'string') return [];
    return [{ text: fact.text, sourceId: fact.sourceId }];
  });
  const sources: IntelligenceSource[] = value.sources.flatMap((item): IntelligenceSource[] => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.label !== 'string') return [];
    return [{
      id: item.id,
      label: item.label,
      provider: typeof item.provider === 'string' ? item.provider : 'AtlasPulse',
      detail: typeof item.detail === 'string' ? item.detail : '',
      live: item.live === true,
    }];
  });
  const followUps = Array.isArray(value.followUps)
    ? value.followUps.filter((item): item is string => typeof item === 'string').slice(0, 4)
    : [];
  return {
    id: typeof value.id === 'string' ? value.id : `live-${Date.now()}`,
    mode: 'live',
    summary: value.summary,
    facts,
    interpretation: value.interpretation,
    sources,
    followUps,
    disclaimer:
      typeof value.disclaimer === 'string'
        ? value.disclaimer
        : 'Live answer from AtlasPulse Intelligence. Verified facts come from retrieved platform data; interpretation is marked separately.',
    createdAt: Date.now(),
  };
}

function parseLiveBriefing(value: unknown): DailyBriefing {
  if (!isRecord(value) || typeof value.summary !== 'string' || !Array.isArray(value.sections)) {
    throw new IntelligenceError('The briefing service returned an unexpected response.');
  }
  const sections = value.sections.flatMap((section) => {
    if (!isRecord(section) || typeof section.title !== 'string' || typeof section.body !== 'string') return [];
    return [{
      title: section.title,
      body: section.body,
      sourceId: typeof section.sourceId === 'string' ? section.sourceId : 'unknown',
    }];
  });
  return {
    mode: 'live',
    title: typeof value.title === 'string' ? value.title : 'Daily briefing',
    summary: value.summary,
    sections,
    sources: Array.isArray(value.sources)
      ? value.sources.flatMap((item): IntelligenceSource[] => {
          if (!isRecord(item) || typeof item.id !== 'string' || typeof item.label !== 'string') return [];
          return [{
            id: item.id,
            label: item.label,
            provider: typeof item.provider === 'string' ? item.provider : 'AtlasPulse',
            detail: typeof item.detail === 'string' ? item.detail : '',
            live: item.live === true,
          }];
        })
      : [],
    disclaimer: typeof value.disclaimer === 'string' ? value.disclaimer : 'Generated from retrieved platform data.',
    generatedAt: Date.now(),
  };
}

async function postToService(body: Record<string, unknown>): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new IntelligenceError(
        response.status === 401 || response.status === 403 || response.status === 503
          ? 'The AtlasPulse Intelligence service is not configured on the server yet.'
          : `The AtlasPulse Intelligence service returned HTTP ${response.status}. Please retry.`,
      );
    }
    return await response.json();
  } catch (cause) {
    if (cause instanceof IntelligenceError) throw cause;
    throw new IntelligenceError(
      controller.signal.aborted
        ? 'The AtlasPulse Intelligence service timed out. Please retry.'
        : 'The AtlasPulse Intelligence service could not be reached. Please retry.',
    );
  } finally {
    window.clearTimeout(timer);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function askIntelligence(question: string): Promise<IntelligenceAnswer> {
  const trimmed = question.trim();
  if (trimmed.length < 2) throw new IntelligenceError('Type a question with at least two characters.', false);
  if (!ENDPOINT) {
    await delay(import.meta.env.MODE === 'test' ? 0 : 380);
    return demoAnswer(trimmed);
  }
  const value = await postToService({ question: trimmed.slice(0, 1000) });
  return parseLiveAnswer(value);
}

export async function getDailyBriefing(): Promise<DailyBriefing> {
  if (!ENDPOINT) {
    await delay(import.meta.env.MODE === 'test' ? 0 : 260);
    return demoBriefing();
  }
  const value = await postToService({ type: 'briefing' });
  return parseLiveBriefing(value);
}

export { demoAnswer as answerFromDemoDataset };
