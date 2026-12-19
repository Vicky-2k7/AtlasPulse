import { ProviderError, fetchProviderJson, type ProviderResponse } from '@/features/data/client';
import {
  DEMO_COUNTRIES,
  demoAirQuality,
  demoApod,
  demoCurrencyHistory,
  demoCurrencyRate,
  demoCurrencyTable,
  demoEarthquakes,
  demoNews,
  demoPlaces,
  demoWeather,
} from '@/features/demo/demoData';
import { isDemoMode } from '@/features/demo/mode';
import { readEnv } from '@/lib/env';

const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';
const OPEN_METEO_AIR = 'https://air-quality-api.open-meteo.com/v1/air-quality';
// Pinned REST Countries v3.1 dataset snapshot (ODbL 1.0). The full record keeps
// population, timezones and calling codes that the smaller world-countries
// package strips out. jsDelivr is the CDN; raw GitHub is the fallback.
const COUNTRIES_SNAPSHOT_COMMIT = 'bfadee4f951682c29970e53677707bc558e80b74';
const WORLD_COUNTRIES_DATASETS = [
  `https://cdn.jsdelivr.net/gh/restcountries/restcountries@${COUNTRIES_SNAPSHOT_COMMIT}/src/main/resources/countriesV3.1.json`,
  `https://raw.githubusercontent.com/restcountries/restcountries/${COUNTRIES_SNAPSHOT_COMMIT}/src/main/resources/countriesV3.1.json`,
];
const FRANKFURTER = 'https://api.frankfurter.dev/v2';
const USGS = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
const GDELT_CONTEXT = 'https://api.gdeltproject.org/api/v2/context/context';
const NASA_APOD = 'https://science.nasa.gov/wp-json/wp/v2/apod-basic';
const OPEN_METEO_GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search';

export interface WeatherData {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    precipitation: number;
    weather_code: number;
  };
  current_units: Record<string, string>;
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    sunrise: string[];
    sunset: string[];
  };
}

export interface CurrencyProvider {
  key: string;
  date: string;
  rate: number;
  excluded?: boolean;
}

export interface CurrencyRate {
  date: string;
  base: string;
  quote: string;
  rate: number;
  providers?: CurrencyProvider[];
}

export interface PlaceCandidate {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  countryCode: string;
  admin1: string;
  timezone: string;
  population: number | null;
}

export interface AirQualityData {
  timezone: string;
  current: {
    time: string;
    pm25: number | null;
    pm10: number | null;
    usAqi: number | null;
    ozone: number | null;
    nitrogenDioxide: number | null;
  };
  units: {
    pm25: string;
    pm10: string;
    usAqi: string;
    ozone: string;
    nitrogenDioxide: string;
  };
  series: { time: string; pm25: number | null; pm10: number | null }[];
}

export interface AirStationReading {
  id: string;
  name: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  pm25: number | null;
  pm10: number | null;
  measuredAt: string | null;
}

export interface AirStationResponse {
  stations: AirStationReading[];
  radiusMetres: number;
  fetchedAt: string;
  provider: string;
}

export interface CountryRecord {
  cca2: string;
  cca3: string;
  name: string;
  officialName: string;
  capital: string[];
  region: string;
  subregion: string;
  population: number;
  area: number;
  languages: string[];
  currencies: string[];
  timezones: string[];
  callingCodes: string[];
  borders: string[];
  coordinates: { latitude: number; longitude: number } | null;
  flag: string;
  flagUrl: string;
}

export interface EarthquakeEvent {
  id: string;
  time: number;
  magnitude: number;
  place: string;
  depthKm: number;
  latitude: number;
  longitude: number;
  tsunami: boolean;
  url: string;
}

export interface NewsArticle {
  url: string;
  title: string;
  seenAt: string;
  domain: string;
  language: string;
  country: string;
  imageUrl: string | null;
  context: string;
}

export interface ApodRecord {
  date: string;
  title: string;
  permalink: string;
  mediaType: 'image' | 'video' | 'iframe';
  explanation: string;
  credit: string;
  copyright: string;
  alt: string;
  /** Displayable image URL for image entries; resolved from hdurl or the entry page. */
  url: string;
  hdUrl: string;
  /** Direct video file for video entries when the feed supplies one. */
  videoUrl: string;
  /** Embeddable player URL for video or iframe entries. */
  embedUrl: string;
  /** Poster image for video entries and fallback preview. */
  thumbnailUrl: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function htmlToPlainText(value: string): string {
  const parsed = new DOMParser().parseFromString(value, 'text/html');
  return parsed.body.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(isNumber);
}

function sanitizeSearchText(value: string, maxLength: number): string {
  let result = '';
  for (const character of value.trim()) {
    const codePoint = character.codePointAt(0) ?? 0;
    if (codePoint < 0x20 || (codePoint >= 0x7f && codePoint <= 0x9f)) continue;
    if (result.length + character.length > maxLength) break;
    result += character;
  }
  return result;
}

function isWeatherData(value: unknown): value is WeatherData {
  if (!isRecord(value) || !isRecord(value.current) || !isRecord(value.current_units)) return false;
  if (!isRecord(value.hourly) || !isRecord(value.daily) || typeof value.timezone !== 'string') return false;
  const current = value.current;
  const hourly = value.hourly;
  const daily = value.daily;
  return (
    typeof current.time === 'string' &&
    isNumber(current.temperature_2m) &&
    isNumber(current.apparent_temperature) &&
    isNumber(current.relative_humidity_2m) &&
    isNumber(current.wind_speed_10m) &&
    isNumber(current.precipitation) &&
    isNumber(current.weather_code) &&
    isStringArray(hourly.time) &&
    isNumberArray(hourly.temperature_2m) &&
    isNumberArray(hourly.precipitation_probability) &&
    isNumberArray(hourly.weather_code) &&
    isStringArray(daily.time) &&
    isNumberArray(daily.weather_code) &&
    isNumberArray(daily.temperature_2m_max) &&
    isNumberArray(daily.temperature_2m_min) &&
    isNumberArray(daily.precipitation_sum) &&
    isStringArray(daily.sunrise) &&
    isStringArray(daily.sunset)
  );
}

function isCurrencyRate(value: unknown): value is CurrencyRate {
  if (!(
    isRecord(value) &&
    typeof value.date === 'string' &&
    typeof value.base === 'string' &&
    typeof value.quote === 'string' &&
    isNumber(value.rate)
  )) return false;
  if (value.providers === undefined) return true;
  return Array.isArray(value.providers) && value.providers.every((provider) =>
    isRecord(provider) &&
    typeof provider.key === 'string' &&
    typeof provider.date === 'string' &&
    isNumber(provider.rate) &&
    (provider.excluded === undefined || typeof provider.excluded === 'boolean'),
  );
}

function isGeocodingResponse(value: unknown): value is { results?: Record<string, unknown>[] } {
  return isRecord(value) && (value.results === undefined || (Array.isArray(value.results) && value.results.every(isRecord)));
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

interface UsgsFeature {
  id: string;
  properties: Record<string, unknown>;
  geometry: { coordinates: unknown[] };
}

function isUsgsFeature(value: unknown): value is UsgsFeature {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    isRecord(value.properties) &&
    isRecord(value.geometry) &&
    Array.isArray(value.geometry.coordinates)
  );
}

function isUsgsCollection(value: unknown): value is { features: UsgsFeature[] } {
  return isRecord(value) && value.type === 'FeatureCollection' && Array.isArray(value.features) && value.features.every(isUsgsFeature);
}

interface GdeltArticleRecord extends Record<string, unknown> {
  url: string;
  title: string;
}

function isGdeltResponse(value: unknown): value is { articles: GdeltArticleRecord[] } {
  return (
    isRecord(value) &&
    Array.isArray(value.articles) &&
    value.articles.every((article) =>
      isRecord(article) && typeof article.url === 'string' && typeof article.title === 'string',
    )
  );
}

function isApodRecord(value: unknown): value is Record<string, unknown> {
  return (
    isRecord(value) &&
    typeof value.date === 'string' &&
    typeof value.title === 'string' &&
    typeof value.media_type === 'string' &&
    typeof value.explanation === 'string' &&
    (isHttpUrl(value.url) || isHttpUrl(value.hdurl) || isHttpUrl(value.permalink))
  );
}

function isApodResponse(value: unknown): value is Record<string, unknown> | Record<string, unknown>[] {
  return (Array.isArray(value) && value.every(isApodRecord)) || isApodRecord(value);
}

function httpDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function toValidDate(value: string): Date {
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || httpDate(date) !== value) {
    throw new ProviderError('BAD_REQUEST', 'Date', 'Choose a valid calendar date.');
  }
  return date;
}

function withResponse<T, U>(response: ProviderResponse<T>, data: U): ProviderResponse<U> {
  return {
    data,
    fetchedAt: response.fetchedAt,
    stale: response.stale,
    ...(response.warning ? { warning: response.warning } : {}),
    ...(response.demo ? { demo: response.demo } : {}),
  };
}

function demoResponse<T>(data: T): ProviderResponse<T> {
  return { data, fetchedAt: new Date(), stale: false, demo: true };
}

function decodeHtmlEntities(value: string): string {
  return value
    .replaceAll('&#038;', '&')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#039;', "'");
}

function isImageUrl(value: unknown): value is string {
  if (!isHttpUrl(value)) return false;
  try {
    return /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(new URL(value).pathname);
  } catch {
    return false;
  }
}

function isVideoFileUrl(value: unknown): value is string {
  if (!isHttpUrl(value)) return false;
  try {
    return /\.(mp4|m4v|mov|webm|ogv)$/i.test(new URL(value).pathname);
  } catch {
    return false;
  }
}

function isEmbeddableUrl(value: unknown): value is string {
  if (!isHttpUrl(value)) return false;
  try {
    const url = new URL(value);
    return /(^|\.)youtube(-nocookie)?\.com$|(^|\.)vimeo\.com$/i.test(url.hostname) &&
      /\/embed\/|player\./i.test(url.pathname + url.hostname);
  } catch {
    return false;
  }
}

/** Extracts the real media URL from the NASA APOD entry HTML. */
function extractApodHtmlMedia(html: string): { videoUrl: string; embedUrl: string; ogImage: string } {
  const videoSource =
    /<video[^>]*>[\s\S]*?<source[^>]+src=["']([^"']+)["']/i.exec(html)?.[1] ??
    /<video[^>]+src=["']([^"']+)["']/i.exec(html)?.[1] ??
    '';
  const iframeSource = /<iframe[^>]+src=["']([^"']+)["']/i.exec(html)?.[1] ?? '';
  const ogImage =
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html)?.[1] ??
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(html)?.[1] ??
    '';
  const decodedVideo = decodeHtmlEntities(videoSource);
  const decodedEmbed = decodeHtmlEntities(iframeSource);
  const decodedImage = decodeHtmlEntities(ogImage);
  return {
    videoUrl: isHttpUrl(decodedVideo) ? decodedVideo : '',
    embedUrl: isHttpUrl(decodedEmbed) ? decodedEmbed : '',
    ogImage: isHttpUrl(decodedImage) ? decodedImage : '',
  };
}

export function getWeather(latitude: number, longitude: number, signal?: AbortSignal) {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new ProviderError('BAD_REQUEST', 'Open-Meteo', 'Enter a valid latitude and longitude.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse(demoWeather(latitude, longitude)));
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset',
    forecast_days: '7',
    timezone: 'auto',
  });
  return fetchProviderJson({
    provider: 'Open-Meteo',
    url: `${OPEN_METEO}?${params.toString()}`,
    ttlMs: 15 * 60_000,
    signal,
    validate: isWeatherData,
  });
}

export function getCurrencyRate(base: string, quote: string, signal?: AbortSignal) {
  const from = base.toUpperCase();
  const to = quote.toUpperCase();
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
    throw new ProviderError('BAD_REQUEST', 'Frankfurter', 'Choose two valid currency codes.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse(demoCurrencyRate(from, to)));
  return fetchProviderJson({
    provider: 'Frankfurter',
    url: `${FRANKFURTER}/rate/${from}/${to}?expand=providers`,
    ttlMs: 6 * 60 * 60_000,
    signal,
    validate: isCurrencyRate,
  });
}

export function getCurrencyTable(base: string, quotes: readonly string[], signal?: AbortSignal) {
  const from = base.toUpperCase();
  const to = [...new Set(quotes.map((code) => code.toUpperCase()))].filter((code) => code !== from);
  if (!/^[A-Z]{3}$/.test(from) || to.some((code) => !/^[A-Z]{3}$/.test(code))) {
    throw new ProviderError('BAD_REQUEST', 'Frankfurter', 'Choose valid currency codes.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse(demoCurrencyTable(from, to)));
  const params = new URLSearchParams({ base: from, quotes: to.join(','), expand: 'providers' });
  return fetchProviderJson({
    provider: 'Frankfurter',
    url: `${FRANKFURTER}/rates?${params.toString()}`,
    ttlMs: 6 * 60 * 60_000,
    signal,
    validate: (value): value is CurrencyRate[] => Array.isArray(value) && value.every(isCurrencyRate),
  });
}

export function getCurrencyHistory(base: string, quote: string, days = 30, signal?: AbortSignal) {
  const from = base.toUpperCase();
  const to = quote.toUpperCase();
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || !Number.isInteger(days) || days < 2 || days > 90) {
    throw new ProviderError('BAD_REQUEST', 'Frankfurter', 'Choose valid currencies and a supported history window.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse(demoCurrencyHistory(from, to, days)));
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60_000);
  const params = new URLSearchParams({
    from: httpDate(start),
    to: httpDate(end),
    base: from,
    quotes: to,
    expand: 'providers',
  });
  return fetchProviderJson({
    provider: 'Frankfurter',
    url: `${FRANKFURTER}/rates?${params.toString()}`,
    ttlMs: 6 * 60 * 60_000,
    signal,
    validate: (value): value is CurrencyRate[] => Array.isArray(value) && value.every(isCurrencyRate),
  }).then((response) => withResponse(response, response.data.sort((left, right) => left.date.localeCompare(right.date))));
}

const WINDOWS: Record<string, number> = { '1h': 1, '24h': 24, '7d': 24 * 7, '30d': 24 * 30 };

export function getEarthquakes(
  window: string,
  minMagnitude: number,
  signal?: AbortSignal,
): Promise<ProviderResponse<EarthquakeEvent[]>> {
  const hours = WINDOWS[window];
  if (!hours || !Number.isFinite(minMagnitude) || minMagnitude < 0 || minMagnitude > 10) {
    throw new ProviderError('BAD_REQUEST', 'USGS', 'Choose a valid time window and magnitude.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse(demoEarthquakes(window, minMagnitude)));
  const start = new Date(Date.now() - hours * 60 * 60_000);
  const params = new URLSearchParams({
    format: 'geojson',
    starttime: start.toISOString(),
    minmagnitude: String(minMagnitude),
    limit: '500',
    orderby: 'time',
    eventtype: 'earthquake',
  });
  return fetchProviderJson({
    provider: 'USGS',
    url: `${USGS}?${params.toString()}`,
    ttlMs: 5 * 60_000,
    signal,
    validate: isUsgsCollection,
  }).then((response) => {
    const events = response.data.features.flatMap((feature): EarthquakeEvent[] => {
      const properties = feature.properties;
      const [longitude, latitude, depthKm] = feature.geometry.coordinates;
      if (
        !isNumber(properties.time) ||
        !isNumber(properties.mag) ||
        typeof properties.place !== 'string' ||
        !isNumber(longitude) ||
        !isNumber(latitude) ||
        !isNumber(depthKm) ||
        !isHttpUrl(properties.url)
      ) {
        return [];
      }
      return [{
        id: feature.id,
        time: properties.time,
        magnitude: properties.mag,
        place: properties.place,
        depthKm,
        latitude,
        longitude,
        tsunami: properties.tsunami === 1,
        url: properties.url,
      }];
    });
    return withResponse(response, events);
  });
}

const TOPIC_QUERY: Record<string, string> = {
  all: 'world',
  world: 'world',
  climate: 'climate OR climate change',
  economy: 'economy OR inflation OR trade',
  security: 'security OR conflict',
  science: 'science OR research',
};

const NEWS_WINDOWS: Record<string, string> = { '1h': '1h', '24h': '24h', '7d': '7d', '30d': '30d' };

export function getNews(query: string, topic: string, timespan: string, signal?: AbortSignal) {
  const normalizedQuery = sanitizeSearchText(query, 240);
  const topicQuery = TOPIC_QUERY[topic];
  const duration = NEWS_WINDOWS[timespan];
  if (!topicQuery || !duration) {
    throw new ProviderError('BAD_REQUEST', 'GDELT', 'Choose a supported topic and time window.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse(demoNews()));
  const search = [normalizedQuery, topic === 'all' ? '' : `(${topicQuery})`].filter(Boolean).join(' ');
  const params = new URLSearchParams({ query: search || 'world', format: 'json', maxrecords: '50', timespan: duration });
  return fetchProviderJson({
    provider: 'GDELT',
    url: `${GDELT_CONTEXT}?${params.toString()}`,
    ttlMs: 10 * 60_000,
    minIntervalMs: 5_000,
    signal,
    validate: isGdeltResponse,
  }).then((response) => {
    const articles = response.data.articles.flatMap((article): NewsArticle[] => {
      if (!isHttpUrl(article.url)) return [];
      const url = new URL(article.url);
      return [{
        url: url.toString(),
        title: article.title.trim(),
        seenAt: typeof article.seendate === 'string' ? article.seendate : '',
        domain: typeof article.domain === 'string' ? article.domain : url.hostname,
        language: typeof article.language === 'string' ? article.language : '',
        country: typeof article.sourcecountry === 'string' ? article.sourcecountry : '',
        imageUrl: isHttpUrl(article.socialimage) ? article.socialimage : null,
        context: typeof article.sentence === 'string' ? article.sentence : '',
      }];
    });
    return withResponse(response, articles);
  });
}

export function getApod(dateString: string, signal?: AbortSignal): Promise<ProviderResponse<ApodRecord | null>> {
  const date = toValidDate(dateString);
  if (date > new Date(`${httpDate(new Date())}T23:59:59Z`) || date < new Date('1995-06-16T00:00:00Z')) {
    throw new ProviderError('BAD_REQUEST', 'NASA APOD', 'Choose a date from 1995-06-16 through today.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse({ ...demoApod(), date: dateString }));
  const compactDate = dateString.slice(2).replaceAll('-', '');
  return fetchProviderJson({
    provider: 'NASA APOD',
    url: `${NASA_APOD}/${compactDate}`,
    ttlMs: 3 * 60 * 60_000,
    signal,
    validate: isApodResponse,
  }).then((response) => {
    const raw = Array.isArray(response.data) ? response.data[0] : response.data;
    if (!raw) return withResponse(response, null);
    const html = typeof raw.basic_html === 'string' ? raw.basic_html : '';
    const media = extractApodHtmlMedia(html);
    const rawUrl = isHttpUrl(raw.url) ? raw.url : '';
    const rawHd = isHttpUrl(raw.hdurl) ? raw.hdurl : '';
    const mediaType = raw.media_type === 'video' || raw.media_type === 'iframe' ? raw.media_type : 'image';
    const imageCandidate = isImageUrl(rawHd)
      ? rawHd
      : isImageUrl(rawUrl)
        ? rawUrl
        : isImageUrl(media.ogImage)
          ? media.ogImage
          : '';
    const videoCandidate = media.videoUrl || (isVideoFileUrl(rawUrl) ? rawUrl : '');
    const embedCandidate = media.embedUrl || (isEmbeddableUrl(rawUrl) ? rawUrl : '');
    const thumbnailCandidate = isImageUrl(rawHd) ? rawHd : imageCandidate || media.ogImage;
    const record: ApodRecord = {
      date: typeof raw.date === 'string' ? raw.date : dateString,
      title: typeof raw.title === 'string' ? raw.title : 'Untitled APOD entry',
      permalink: isHttpUrl(raw.permalink) ? raw.permalink : `https://apod.nasa.gov/apod/ap${compactDate.slice(2)}.html`,
      mediaType,
      explanation: typeof raw.explanation === 'string' ? raw.explanation : '',
      credit: typeof raw.credit === 'string' ? htmlToPlainText(raw.credit) : '',
      copyright: typeof raw.copyright === 'string' ? htmlToPlainText(raw.copyright) : '',
      alt: typeof raw.alt === 'string' ? raw.alt : '',
      url: mediaType === 'image' ? imageCandidate : videoCandidate || embedCandidate || thumbnailCandidate,
      hdUrl: isImageUrl(rawHd) ? rawHd : '',
      videoUrl: mediaType === 'video' ? videoCandidate : '',
      embedUrl: mediaType === 'image' ? '' : mediaType === 'iframe' ? embedCandidate || rawUrl : embedCandidate,
      thumbnailUrl: thumbnailCandidate,
    };
    return withResponse(response, record);
  });
}

export function searchPlaces(query: string, signal?: AbortSignal): Promise<ProviderResponse<PlaceCandidate[]>> {
  const name = sanitizeSearchText(query, 100);
  if (name.length < 2) {
    throw new ProviderError('BAD_REQUEST', 'Open-Meteo geocoding', 'Enter at least two characters to search for a place.');
  }
  if (isDemoMode()) return Promise.resolve(demoResponse(demoPlaces(name)));
  const params = new URLSearchParams({ name, count: '10', language: 'en', format: 'json' });
  return fetchProviderJson({
    provider: 'Open-Meteo geocoding',
    url: `${OPEN_METEO_GEOCODING}?${params.toString()}`,
    ttlMs: 24 * 60 * 60_000,
    signal,
    validate: isGeocodingResponse,
  }).then((response) => {
    const candidates = (response.data.results ?? []).flatMap((candidate): PlaceCandidate[] => {
      if (
        !Number.isInteger(candidate.id) ||
        typeof candidate.name !== 'string' ||
        !isNumber(candidate.latitude) ||
        !isNumber(candidate.longitude) ||
        candidate.latitude < -90 || candidate.latitude > 90 ||
        candidate.longitude < -180 || candidate.longitude > 180
      ) {
        return [];
      }
      return [{
        id: candidate.id as number,
        name: candidate.name,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        country: typeof candidate.country === 'string' ? candidate.country : '',
        countryCode: typeof candidate.country_code === 'string' ? candidate.country_code : '',
        admin1: typeof candidate.admin1 === 'string' ? candidate.admin1 : '',
        timezone: typeof candidate.timezone === 'string' ? candidate.timezone : '',
        population: isNumber(candidate.population) ? candidate.population : null,
      }];
    });
    return withResponse(response, candidates);
  });
}

function finiteOrNull(value: unknown): number | null {
  return isNumber(value) ? value : null;
}

function isAirQualityResponse(value: unknown): value is {
  timezone?: unknown;
  current?: unknown;
  current_units?: unknown;
  hourly?: unknown;
} {
  return isRecord(value) && isRecord(value['current']) && isRecord(value['hourly']);
}

/** Modeled air-quality estimate from the CAMS global model via Open-Meteo. */
export function getAirQuality(latitude: number, longitude: number, signal?: AbortSignal): Promise<ProviderResponse<AirQualityData>> {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new ProviderError('BAD_REQUEST', 'Open-Meteo Air Quality', 'Enter a valid latitude and longitude.');
  }
  if (isDemoMode()) {
    const air = demoAirQuality(latitude, longitude);
    const data: AirQualityData = {
      timezone: 'UTC',
      current: {
        time: air.measuredAt.slice(0, 16),
        pm25: air.pm25,
        pm10: air.pm10,
        usAqi: null,
        ozone: null,
        nitrogenDioxide: null,
      },
      units: { pm25: 'µg/m³', pm10: 'µg/m³', usAqi: 'USAQI', ozone: 'µg/m³', nitrogenDioxide: 'µg/m³' },
      series: air.series.map((point) => ({ time: point.time, pm25: point.pm25, pm10: point.pm10 })),
    };
    return Promise.resolve(demoResponse(data));
  }
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'pm10,pm2_5,us_aqi,ozone,nitrogen_dioxide',
    hourly: 'pm10,pm2_5',
    past_days: '1',
    forecast_days: '1',
    timezone: 'auto',
  });
  return fetchProviderJson({
    provider: 'Open-Meteo Air Quality',
    url: `${OPEN_METEO_AIR}?${params.toString()}`,
    ttlMs: 30 * 60_000,
    signal,
    validate: isAirQualityResponse,
  }).then((response) => {
    const raw = response.data;
    const current = isRecord(raw.current) ? raw.current : {};
    const units = isRecord(raw.current_units) ? raw.current_units : {};
    const hourly = isRecord(raw.hourly) ? raw.hourly : {};
    const times = isStringArray(hourly['time']) ? hourly['time'] : [];
    const pm25Values = Array.isArray(hourly['pm2_5']) ? hourly['pm2_5'] : [];
    const pm10Values = Array.isArray(hourly['pm10']) ? hourly['pm10'] : [];
    const currentTime = typeof current['time'] === 'string' ? current['time'] : '';
    const series = times
      .map((time, index) => ({
        time,
        pm25: finiteOrNull(pm25Values[index]),
        pm10: finiteOrNull(pm10Values[index]),
      }))
      .filter((point) => !currentTime || point.time <= currentTime.slice(0, 13) || point.time <= currentTime)
      .slice(-24);
    const data: AirQualityData = {
      timezone: typeof raw.timezone === 'string' ? raw.timezone : '',
      current: {
        time: currentTime,
        pm25: finiteOrNull(current['pm2_5']),
        pm10: finiteOrNull(current['pm10']),
        usAqi: finiteOrNull(current['us_aqi']),
        ozone: finiteOrNull(current['ozone']),
        nitrogenDioxide: finiteOrNull(current['nitrogen_dioxide']),
      },
      units: {
        pm25: typeof units['pm2_5'] === 'string' ? units['pm2_5'] : 'µg/m³',
        pm10: typeof units['pm10'] === 'string' ? units['pm10'] : 'µg/m³',
        usAqi: typeof units['us_aqi'] === 'string' ? units['us_aqi'] : 'USAQI',
        ozone: typeof units['ozone'] === 'string' ? units['ozone'] : 'µg/m³',
        nitrogenDioxide: typeof units['nitrogen_dioxide'] === 'string' ? units['nitrogen_dioxide'] : 'µg/m³',
      },
      series,
    };
    return withResponse(response, data);
  });
}

/** True when an optional OpenAQ station endpoint is configured at build time. */
export function airStationsEndpoint(): string {
  return readEnv('VITE_AIR_STATIONS_ENDPOINT', '');
}

function isAirStationResponse(value: unknown): value is { data: unknown[]; meta?: unknown } {
  return isRecord(value) && Array.isArray(value['data']);
}

/** Ground-station measurements from the optional server route backed by OpenAQ v3. */
export function getAirStations(latitude: number, longitude: number, signal?: AbortSignal): Promise<ProviderResponse<AirStationResponse>> {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new ProviderError('BAD_REQUEST', 'OpenAQ', 'Enter a valid latitude and longitude.');
  }
  const endpoint = airStationsEndpoint();
  if (!endpoint) {
    throw new ProviderError('NOT_CONFIGURED', 'OpenAQ', 'OpenAQ station measurements need a configured server route.');
  }
  const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude), radius: '25000' });
  return fetchProviderJson({
    provider: 'OpenAQ',
    url: `${endpoint}?${params.toString()}`,
    ttlMs: 30 * 60_000,
    signal,
    validate: isAirStationResponse,
  }).then((response) => {
    const meta = isRecord(response.data.meta) ? response.data.meta : {};
    const stations: AirStationReading[] = response.data.data.flatMap((entry): AirStationReading[] => {
      if (!isRecord(entry) || typeof entry['name'] !== 'string') return [];
      const idValue = entry['id'];
      const id = typeof idValue === 'string' || typeof idValue === 'number' ? String(idValue) : entry['name'];
      return [{
        id,
        name: entry['name'],
        country: typeof entry['country'] === 'string' ? entry['country'] : '',
        latitude: finiteOrNull(entry['latitude']),
        longitude: finiteOrNull(entry['longitude']),
        distanceKm: finiteOrNull(entry['distanceKm']),
        pm25: finiteOrNull(entry['pm25']),
        pm10: finiteOrNull(entry['pm10']),
        measuredAt: typeof entry['measuredAt'] === 'string' ? entry['measuredAt'] : null,
      }];
    });
    return withResponse(response, {
      stations,
      radiusMetres: finiteOrNull(meta['radiusMetres']) ?? 25_000,
      fetchedAt: typeof meta['fetchedAt'] === 'string' ? meta['fetchedAt'] : response.fetchedAt.toISOString(),
      provider: typeof meta['provider'] === 'string' ? meta['provider'] : 'OpenAQ v3',
    });
  });
}

function flagEmoji(cca2: string): string {
  const code = cca2.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0)));
}

function normalizeCountry(raw: unknown): CountryRecord | null {
  if (!isRecord(raw)) return null;
  const name = isRecord(raw['name']) ? raw['name'] : {};
  const cca2 = typeof raw['cca2'] === 'string' ? raw['cca2'].toUpperCase() : '';
  const cca3 = typeof raw['cca3'] === 'string' ? raw['cca3'].toUpperCase() : '';
  const commonName = typeof name['common'] === 'string' ? name['common'] : typeof raw['name'] === 'string' ? raw['name'] : '';
  if (!/^[A-Z]{2}$/.test(cca2) || !/^[A-Z]{3}$/.test(cca3) || !commonName) return null;

  const languages = isRecord(raw['languages'])
    ? Object.values(raw['languages']).filter((value): value is string => typeof value === 'string')
    : Array.isArray(raw['languages'])
      ? raw['languages'].filter((value): value is string => typeof value === 'string')
      : [];
  const currencies = isRecord(raw['currencies'])
    ? Object.entries(raw['currencies']).map(([code, value]) => {
        const currencyName = isRecord(value) && typeof value['name'] === 'string' ? value['name'] : '';
        return currencyName ? `${code} — ${currencyName}` : code;
      })
    : [];
  const idd = isRecord(raw['idd']) ? raw['idd'] : {};
  const root = typeof idd['root'] === 'string' ? idd['root'] : '';
  const suffixes = Array.isArray(idd['suffixes'])
    ? idd['suffixes'].filter((value): value is string => typeof value === 'string')
    : [];
  const callingCodes = root
    ? suffixes.length === 1
      ? [`${root}${suffixes[0]}`]
      : [root, ...suffixes.slice(0, 4).map((suffix) => `${root}${suffix}`)]
    : [];
  const latlng = Array.isArray(raw['latlng']) ? raw['latlng'] : [];
  const latitude = finiteOrNull(latlng[0]);
  const longitude = finiteOrNull(latlng[1]);
  const flags = isRecord(raw['flags']) ? raw['flags'] : {};
  const flagUrl = typeof flags['png'] === 'string' && isHttpUrl(flags['png'])
    ? flags['png']
    : `https://flagcdn.com/w80/${cca2.toLowerCase()}.png`;

  return {
    cca2,
    cca3,
    name: commonName,
    officialName: typeof name['official'] === 'string' ? name['official'] : commonName,
    capital: Array.isArray(raw['capital'])
      ? raw['capital'].filter((value): value is string => typeof value === 'string')
      : typeof raw['capital'] === 'string'
        ? [raw['capital']]
        : [],
    region: typeof raw['region'] === 'string' ? raw['region'] : 'Unspecified',
    subregion: typeof raw['subregion'] === 'string' ? raw['subregion'] : '',
    population: finiteOrNull(raw['population']) ?? 0,
    area: finiteOrNull(raw['area']) ?? 0,
    languages,
    currencies,
    timezones: Array.isArray(raw['timezones'])
      ? raw['timezones'].filter((value): value is string => typeof value === 'string')
      : [],
    callingCodes,
    borders: Array.isArray(raw['borders'])
      ? raw['borders'].filter((value): value is string => typeof value === 'string')
      : [],
    coordinates: latitude !== null && longitude !== null ? { latitude, longitude } : null,
    flag: flagEmoji(cca2),
    flagUrl,
  };
}

function isCountryArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.some((entry) => isRecord(entry) && typeof entry['cca2'] === 'string');
}

function normalizeCountryList(payload: unknown): CountryRecord[] {
  const list = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload['data'])
      ? payload['data']
      : [];
  return list
    .map(normalizeCountry)
    .filter((country): country is CountryRecord => country !== null);
}

/**
 * Country profiles from the public world-countries dataset (REST Countries
 * data, ODbL 1.0) served by jsDelivr. An optional server route
 * (VITE_COUNTRIES_ENDPOINT, backed by the worker's REST Countries v5 key)
 * takes precedence when configured; the CDN dataset is the fallback.
 */
export function getCountries(signal?: AbortSignal): Promise<ProviderResponse<CountryRecord[]>> {
  if (isDemoMode()) {
    const countries: CountryRecord[] = DEMO_COUNTRIES.map((country) => ({
      cca2: country.cca2,
      cca3: country.cca3,
      name: country.name,
      officialName: country.officialName,
      capital: [country.capital],
      region: country.region,
      subregion: country.subregion,
      population: country.population,
      area: country.area,
      languages: [...country.languages],
      currencies: [...country.currencies],
      timezones: [...country.timezones],
      callingCodes: [],
      borders: [...country.borders],
      coordinates: null,
      flag: country.flag,
      flagUrl: `https://flagcdn.com/w80/${country.cca2.toLowerCase()}.png`,
    }));
    return Promise.resolve(demoResponse(countries));
  }
  const endpoint = readEnv('VITE_COUNTRIES_ENDPOINT', '');
  const loadDataset = async (): Promise<ProviderResponse<CountryRecord[]>> => {
    let lastError: unknown = new ProviderError('UPSTREAM_ERROR', 'REST Countries dataset', 'The country dataset could not be reached. Please retry.', true);
    for (const url of WORLD_COUNTRIES_DATASETS) {
      try {
        const response = await fetchProviderJson({
          provider: 'REST Countries dataset',
          url,
          ttlMs: 24 * 60 * 60_000,
          signal,
          validate: isCountryArray,
        });
        return withResponse(response, normalizeCountryList(response.data));
      } catch (error) {
        lastError = error;
        if (signal?.aborted) throw error;
      }
    }
    throw lastError;
  };

  if (!endpoint) return loadDataset();
  return fetchProviderJson({
    provider: 'REST Countries v5',
    url: endpoint,
    ttlMs: 24 * 60 * 60_000,
    signal,
    validate: (value): value is unknown => isCountryArray(value) || (isRecord(value) && isCountryArray(value['data'])),
  }).then(
    (response) => withResponse(response, normalizeCountryList(response.data)),
    () => loadDataset(),
  );
}
