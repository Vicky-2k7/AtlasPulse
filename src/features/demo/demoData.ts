import type {
  ApodRecord,
  CurrencyRate,
  EarthquakeEvent,
  NewsArticle,
  PlaceCandidate,
  WeatherData,
} from '@/features/data/providers';

/**
 * Deterministic demonstration datasets for offline demo mode.
 * Values are fixed sample content, not live readings. Every surface that
 * renders them must show a Demo label.
 */

export const DEMO_LABEL = 'AtlasPulse demo dataset';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isoLocalHour(date: Date): string {
  return `${isoDate(date)}T${pad(date.getHours())}:00`;
}

function compactUtc(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

interface DemoCity {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  baseTemperature: number;
}

export const DEMO_CITIES: readonly DemoCity[] = [
  { name: 'Hyderabad', latitude: 17.385, longitude: 78.4867, timezone: 'Asia/Kolkata', baseTemperature: 27 },
  { name: 'London', latitude: 51.5072, longitude: -0.1276, timezone: 'Europe/London', baseTemperature: 9 },
  { name: 'New York', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York', baseTemperature: 6 },
  { name: 'Tokyo', latitude: 35.6762, longitude: 139.6503, timezone: 'Asia/Tokyo', baseTemperature: 12 },
  { name: 'Sydney', latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney', baseTemperature: 24 },
  { name: 'Paris', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris', baseTemperature: 8 },
  { name: 'Delhi', latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata', baseTemperature: 21 },
  { name: 'Mumbai', latitude: 19.076, longitude: 72.8777, timezone: 'Asia/Kolkata', baseTemperature: 29 },
];

export function nearestDemoCity(latitude: number, longitude: number): DemoCity | null {
  let best: DemoCity | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const city of DEMO_CITIES) {
    const distance = Math.hypot(city.latitude - latitude, city.longitude - longitude);
    if (distance < bestDistance) {
      best = city;
      bestDistance = distance;
    }
  }
  return bestDistance <= 8 ? best : null;
}

export function demoWeather(latitude: number, longitude: number): WeatherData {
  const city = nearestDemoCity(latitude, longitude);
  const timezone = city?.timezone ?? 'UTC';
  const base = city?.baseTemperature ?? Math.round(22 - Math.abs(latitude) * 0.25);
  const now = new Date();
  const startHour = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0);

  const hourlyTimes: string[] = [];
  const hourlyTemps: number[] = [];
  const hourlyPrecip: number[] = [];
  const hourlyCodes: number[] = [];
  for (let index = 0; index < 24; index += 1) {
    const point = new Date(startHour.getTime() + index * 3_600_000);
    hourlyTimes.push(isoLocalHour(point));
    const curve = base + 4 * Math.sin(((point.getHours() - 6) / 24) * Math.PI * 2);
    hourlyTemps.push(Number(curve.toFixed(1)));
    hourlyPrecip.push(Math.round(10 + 20 * Math.max(0, Math.sin((point.getHours() / 24) * Math.PI * 2))));
    hourlyCodes.push(index % 6 === 0 ? 3 : 2);
  }

  const dailyTimes: string[] = [];
  const dailyCodes: number[] = [];
  const dailyMax: number[] = [];
  const dailyMin: number[] = [];
  const dailyPrecip: number[] = [];
  const sunrises: string[] = [];
  const sunsets: string[] = [];
  for (let index = 0; index < 7; index += 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index);
    const date = isoDate(day);
    dailyTimes.push(date);
    dailyCodes.push(index % 3 === 0 ? 3 : index % 3 === 1 ? 2 : 1);
    dailyMax.push(Number((base + 5 - index * 0.2).toFixed(1)));
    dailyMin.push(Number((base - 4 + index * 0.1).toFixed(1)));
    dailyPrecip.push(Number((index * 0.8).toFixed(1)));
    sunrises.push(`${date}T06:30`);
    sunsets.push(`${date}T18:15`);
  }

  const currentTemp = hourlyTemps[0] ?? base;
  return {
    timezone,
    current: {
      time: hourlyTimes[0] ?? isoLocalHour(startHour),
      temperature_2m: currentTemp,
      apparent_temperature: Number((currentTemp - 1).toFixed(1)),
      relative_humidity_2m: 62,
      wind_speed_10m: 11.4,
      precipitation: 0,
      weather_code: 2,
    },
    current_units: { temperature_2m: '°C', wind_speed_10m: 'km/h', precipitation: 'mm' },
    hourly: {
      time: hourlyTimes,
      temperature_2m: hourlyTemps,
      precipitation_probability: hourlyPrecip,
      weather_code: hourlyCodes,
    },
    daily: {
      time: dailyTimes,
      weather_code: dailyCodes,
      temperature_2m_max: dailyMax,
      temperature_2m_min: dailyMin,
      precipitation_sum: dailyPrecip,
      sunrise: sunrises,
      sunset: sunsets,
    },
  };
}

const USD_RATES: Readonly<Record<string, number>> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 156.4,
  CHF: 0.88,
  CAD: 1.38,
  AUD: 1.53,
  NZD: 1.66,
  CNY: 7.24,
  INR: 83.2,
  BRL: 5.05,
  MXN: 17.1,
  ZAR: 18.4,
  SEK: 10.5,
  NOK: 10.7,
  DKK: 6.87,
  PLN: 3.98,
  TRY: 34.2,
  SGD: 1.34,
  HKD: 7.8,
  KRW: 1380,
  THB: 34.5,
  IDR: 15800,
  AED: 3.67,
  SAR: 3.75,
  ILS: 3.7,
  CZK: 22.8,
  HUF: 355,
  RON: 4.58,
  CLP: 940,
};

function usdRate(code: string): number {
  return USD_RATES[code.toUpperCase()] ?? 1;
}

export function demoCurrencyRate(base: string, quote: string): CurrencyRate {
  const from = base.toUpperCase();
  const to = quote.toUpperCase();
  const date = isoDate(new Date());
  const rate = Number((usdRate(to) / usdRate(from)).toFixed(5));
  return {
    date,
    base: from,
    quote: to,
    rate,
    providers: [{ key: 'DEMO', date, rate, excluded: false }],
  };
}

export function demoCurrencyTable(base: string, quotes: readonly string[]): CurrencyRate[] {
  const from = base.toUpperCase();
  return [...new Set(quotes.map((code) => code.toUpperCase()))]
    .filter((code) => code !== from)
    .map((quote) => demoCurrencyRate(from, quote));
}

export function demoCurrencyHistory(base: string, quote: string, days: number): CurrencyRate[] {
  const from = base.toUpperCase();
  const to = quote.toUpperCase();
  const today = new Date();
  const baseRate = usdRate(to) / usdRate(from);
  const rows: CurrencyRate[] = [];
  for (let index = days - 1; index >= 0; index -= 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - index);
    const date = isoDate(day);
    const wave = 1 + 0.018 * Math.sin((days - index) / 4.5);
    const rate = Number((baseRate * wave).toFixed(5));
    rows.push({
      date,
      base: from,
      quote: to,
      rate,
      providers: [{ key: 'DEMO', date, rate, excluded: false }],
    });
  }
  return rows;
}

export function demoNews(): NewsArticle[] {
  const now = Date.now();
  const items: ReadonlyArray<{ title: string; domain: string; country: string; context: string; hoursAgo: number }> = [
    {
      title: 'Demo: Coastal cities agree a shared flood-warning standard',
      domain: 'demo.atlaspulse.example',
      country: 'Netherlands',
      context: 'Demonstration headline. A sample item used to show how AtlasPulse presents news with source attribution.',
      hoursAgo: 1,
    },
    {
      title: 'Demo: Regional grid operators publish winter demand outlook',
      domain: 'demo.atlaspulse.example',
      country: 'Japan',
      context: 'Demonstration headline. No live publisher article is linked from demo mode.',
      hoursAgo: 3,
    },
    {
      title: 'Demo: Researchers map monsoon rainfall with open satellite data',
      domain: 'demo.atlaspulse.example',
      country: 'India',
      context: 'Demonstration headline. Values and dates are sample content from the built-in demo dataset.',
      hoursAgo: 5,
    },
    {
      title: 'Demo: Ports trial shared schedules to cut cargo waiting times',
      domain: 'demo.atlaspulse.example',
      country: 'Singapore',
      context: 'Demonstration headline. Use live mode to search real GDELT coverage.',
      hoursAgo: 8,
    },
    {
      title: 'Demo: Space weather centre reports quiet geomagnetic conditions',
      domain: 'demo.atlaspulse.example',
      country: 'United States',
      context: 'Demonstration headline. This is not a live space-weather report.',
      hoursAgo: 12,
    },
    {
      title: 'Demo: Central banks keep reference rates steady over the week',
      domain: 'demo.atlaspulse.example',
      country: 'Germany',
      context: 'Demonstration headline. Currency values in demo mode are sample reference rates.',
      hoursAgo: 18,
    },
  ];
  return items.map((item, index) => ({
    url: `https://example.com/atlaspulse-demo/news-${index + 1}`,
    title: item.title,
    seenAt: compactUtc(new Date(now - item.hoursAgo * 3_600_000)),
    domain: item.domain,
    language: 'English',
    country: item.country,
    imageUrl: null,
    context: item.context,
  }));
}

export function demoEarthquakes(window: string, minMagnitude: number): EarthquakeEvent[] {
  const hours = window === '1h' ? 1 : window === '7d' ? 24 * 7 : window === '30d' ? 24 * 30 : 24;
  const now = Date.now();
  const events: ReadonlyArray<Omit<EarthquakeEvent, 'time'>> = [
    { id: 'demo-quake-1', magnitude: 6.1, place: 'Demo: 120 km east of Sendai, Japan', depthKm: 32.4, latitude: 38.27, longitude: 142.37, tsunami: false, url: 'https://earthquake.usgs.gov/' },
    { id: 'demo-quake-2', magnitude: 5.4, place: 'Demo: 45 km south of Hyderabad, India', depthKm: 10.2, latitude: 16.98, longitude: 78.49, tsunami: false, url: 'https://earthquake.usgs.gov/' },
    { id: 'demo-quake-3', magnitude: 4.9, place: 'Demo: 80 km west of Valparaiso, Chile', depthKm: 24.8, latitude: -33.05, longitude: -72.4, tsunami: false, url: 'https://earthquake.usgs.gov/' },
    { id: 'demo-quake-4', magnitude: 4.7, place: 'Demo: 30 km north of Anchorage, Alaska', depthKm: 41.5, latitude: 61.5, longitude: -149.9, tsunami: false, url: 'https://earthquake.usgs.gov/' },
    { id: 'demo-quake-5', magnitude: 4.6, place: 'Demo: 60 km east of Christchurch, New Zealand', depthKm: 15.3, latitude: -43.53, longitude: 173.2, tsunami: false, url: 'https://earthquake.usgs.gov/' },
  ];
  const offsets = [0.5, 2, 5, 9, 16];
  return events
    .map((event, index) => ({ ...event, time: now - (offsets[index] ?? 1) * 3_600_000 }))
    .filter((event) => event.magnitude >= minMagnitude && (now - event.time) <= hours * 3_600_000);
}

export function demoApod(): ApodRecord {
  const date = isoDate(new Date());
  return {
    date,
    title: 'Demo entry: The Atlas Nebula',
    permalink: 'https://apod.nasa.gov/',
    mediaType: 'image',
    explanation:
      'Demonstration entry for AtlasPulse demo mode. This is a locally stored sample illustration, not a live NASA Astronomy Picture of the Day entry. Switch to live mode to load the real NASA feed.',
    credit: DEMO_LABEL,
    copyright: DEMO_LABEL,
    alt: 'Illustration of a blue and cyan nebula with scattered stars.',
    url: '/demo-apod.svg',
    hdUrl: '/demo-apod.svg',
    videoUrl: '',
    embedUrl: '',
    thumbnailUrl: '/demo-apod.svg',
  };
}

const DEMO_PLACES: readonly PlaceCandidate[] = [
  { id: 1, name: 'Hyderabad', latitude: 17.38405, longitude: 78.45636, country: 'India', countryCode: 'IN', admin1: 'Telangana', timezone: 'Asia/Kolkata', population: 6_993_262 },
  { id: 2, name: 'Hyderabad', latitude: 25.39689, longitude: 68.37718, country: 'Pakistan', countryCode: 'PK', admin1: 'Sindh', timezone: 'Asia/Karachi', population: 1_921_275 },
  { id: 3, name: 'London', latitude: 51.50853, longitude: -0.12574, country: 'United Kingdom', countryCode: 'GB', admin1: 'England', timezone: 'Europe/London', population: 8_961_989 },
  { id: 4, name: 'New York', latitude: 40.71427, longitude: -74.00597, country: 'United States', countryCode: 'US', admin1: 'New York', timezone: 'America/New_York', population: 8_804_190 },
  { id: 5, name: 'Tokyo', latitude: 35.6895, longitude: 139.69171, country: 'Japan', countryCode: 'JP', admin1: 'Tokyo', timezone: 'Asia/Tokyo', population: 8_336_599 },
  { id: 6, name: 'Sydney', latitude: -33.86785, longitude: 151.20732, country: 'Australia', countryCode: 'AU', admin1: 'New South Wales', timezone: 'Australia/Sydney', population: 5_312_163 },
  { id: 7, name: 'Paris', latitude: 48.85341, longitude: 2.3488, country: 'France', countryCode: 'FR', admin1: 'Île-de-France', timezone: 'Europe/Paris', population: 2_138_551 },
  { id: 8, name: 'New Delhi', latitude: 28.63576, longitude: 77.22445, country: 'India', countryCode: 'IN', admin1: 'Delhi', timezone: 'Asia/Kolkata', population: 317_797 },
  { id: 9, name: 'Delhi', latitude: 28.65195, longitude: 77.23149, country: 'India', countryCode: 'IN', admin1: 'Delhi', timezone: 'Asia/Kolkata', population: 10_927_900 },
  { id: 10, name: 'Bengaluru', latitude: 12.97194, longitude: 77.59369, country: 'India', countryCode: 'IN', admin1: 'Karnataka', timezone: 'Asia/Kolkata', population: 8_443_675 },
  { id: 11, name: 'Mumbai', latitude: 19.07283, longitude: 72.88261, country: 'India', countryCode: 'IN', admin1: 'Maharashtra', timezone: 'Asia/Kolkata', population: 12_691_836 },
  { id: 12, name: 'Berlin', latitude: 52.52437, longitude: 13.41053, country: 'Germany', countryCode: 'DE', admin1: 'Berlin', timezone: 'Europe/Berlin', population: 3_426_354 },
];

export function demoPlaces(query: string): PlaceCandidate[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];
  const alias = needle === 'bangalore' ? 'bengaluru' : needle;
  return DEMO_PLACES.filter(
    (place) =>
      place.name.toLowerCase().includes(alias) ||
      place.country.toLowerCase().includes(alias) ||
      place.admin1.toLowerCase().includes(alias),
  ).slice(0, 10);
}

export interface DemoCountry {
  name: string;
  officialName: string;
  cca2: string;
  cca3: string;
  capital: string;
  region: string;
  subregion: string;
  population: number;
  area: number;
  languages: string[];
  currencies: string[];
  borders: string[];
  timezones: string[];
  flag: string;
}

export const DEMO_COUNTRIES: readonly DemoCountry[] = [
  { name: 'India', officialName: 'Republic of India', cca2: 'IN', cca3: 'IND', capital: 'New Delhi', region: 'Asia', subregion: 'Southern Asia', population: 1_428_627_663, area: 3_287_263, languages: ['English', 'Hindi', 'Tamil'], currencies: ['INR — Indian rupee'], borders: ['BGD', 'BTN', 'CHN', 'MMR', 'NPL', 'PAK'], timezones: ['UTC+05:30'], flag: '🇮🇳' },
  { name: 'United Kingdom', officialName: 'United Kingdom of Great Britain and Northern Ireland', cca2: 'GB', cca3: 'GBR', capital: 'London', region: 'Europe', subregion: 'Northern Europe', population: 67_736_802, area: 242_900, languages: ['English'], currencies: ['GBP — Pound sterling'], borders: ['IRL'], timezones: ['UTC±00:00', 'UTC+01:00'], flag: '🇬🇧' },
  { name: 'Japan', officialName: 'Japan', cca2: 'JP', cca3: 'JPN', capital: 'Tokyo', region: 'Asia', subregion: 'Eastern Asia', population: 123_294_513, area: 377_930, languages: ['Japanese'], currencies: ['JPY — Japanese yen'], borders: [], timezones: ['UTC+09:00'], flag: '🇯🇵' },
  { name: 'United States', officialName: 'United States of America', cca2: 'US', cca3: 'USA', capital: 'Washington, D.C.', region: 'Americas', subregion: 'North America', population: 334_914_895, area: 9_372_610, languages: ['English'], currencies: ['USD — United States dollar'], borders: ['CAN', 'MEX'], timezones: ['UTC−12:00', 'UTC−11:00', 'UTC−10:00', 'UTC−09:00', 'UTC−08:00', 'UTC−07:00', 'UTC−06:00', 'UTC−05:00', 'UTC−04:00', 'UTC+10:00', 'UTC+12:00'], flag: '🇺🇸' },
  { name: 'Australia', officialName: 'Commonwealth of Australia', cca2: 'AU', cca3: 'AUS', capital: 'Canberra', region: 'Oceania', subregion: 'Australia and New Zealand', population: 26_439_111, area: 7_692_024, languages: ['English'], currencies: ['AUD — Australian dollar'], borders: [], timezones: ['UTC+05:00', 'UTC+06:30', 'UTC+07:00', 'UTC+08:00', 'UTC+09:30', 'UTC+10:00', 'UTC+10:30', 'UTC+11:00'], flag: '🇦🇺' },
  { name: 'Brazil', officialName: 'Federative Republic of Brazil', cca2: 'BR', cca3: 'BRA', capital: 'Brasília', region: 'Americas', subregion: 'South America', population: 216_422_446, area: 8_515_767, languages: ['Portuguese'], currencies: ['BRL — Brazilian real'], borders: ['ARG', 'BOL', 'COL', 'GUF', 'GUY', 'PRY', 'PER', 'SUR', 'URY', 'VEN'], timezones: ['UTC−05:00', 'UTC−04:00', 'UTC−03:00', 'UTC−02:00'], flag: '🇧🇷' },
  { name: 'Germany', officialName: 'Federal Republic of Germany', cca2: 'DE', cca3: 'DEU', capital: 'Berlin', region: 'Europe', subregion: 'Western Europe', population: 83_294_633, area: 357_114, languages: ['German'], currencies: ['EUR — Euro'], borders: ['AUT', 'BEL', 'CZE', 'DNK', 'FRA', 'LUX', 'NLD', 'POL', 'CHE'], timezones: ['UTC+01:00', 'UTC+02:00'], flag: '🇩🇪' },
  { name: 'South Africa', officialName: 'Republic of South Africa', cca2: 'ZA', cca3: 'ZAF', capital: 'Pretoria', region: 'Africa', subregion: 'Southern Africa', population: 60_414_495, area: 1_221_037, languages: ['Afrikaans', 'English', 'Zulu'], currencies: ['ZAR — South African rand'], borders: ['BWA', 'LSO', 'MOZ', 'NAM', 'SWZ', 'ZWE'], timezones: ['UTC+02:00'], flag: '🇿🇦' },
];

export interface DemoAirReading {
  station: string;
  distanceKm: number;
  pm25: number;
  pm10: number;
  measuredAt: string;
  series: { time: string; pm25: number; pm10: number }[];
}

export function demoAirQuality(latitude: number, longitude: number): DemoAirReading {
  const city = nearestDemoCity(latitude, longitude);
  const seed = Math.abs(Math.round(latitude * 10 + longitude * 10));
  const pm25 = Number((8 + (seed % 17) + 0.4).toFixed(1));
  const pm10 = Number((pm25 * 1.65).toFixed(1));
  const now = new Date();
  const series: DemoAirReading['series'] = [];
  for (let index = 23; index >= 0; index -= 1) {
    const point = new Date(now.getTime() - index * 3_600_000);
    const wave = 1 + 0.18 * Math.sin((index / 24) * Math.PI * 2);
    series.push({
      time: isoLocalHour(point),
      pm25: Number((pm25 * wave).toFixed(1)),
      pm10: Number((pm10 * wave).toFixed(1)),
    });
  }
  return {
    station: city ? `${city.name} demo monitoring station` : 'Demo monitoring station',
    distanceKm: Number((1.2 + (seed % 9) * 0.4).toFixed(1)),
    pm25,
    pm10,
    measuredAt: new Date(now.getTime() - 45 * 60_000).toISOString(),
    series,
  };
}
