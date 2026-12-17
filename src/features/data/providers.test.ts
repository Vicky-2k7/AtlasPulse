import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearProviderCache, ProviderError } from '@/features/data/client';
import { setDemoMode } from '@/features/demo/mode';
import { getAirQuality, getApod, getCountries, getCurrencyHistory, getCurrencyRate, getCurrencyTable, getEarthquakes, getNews, getWeather, searchPlaces } from '@/features/data/providers';

function jsonResponse(data: unknown) {
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}

describe('public provider adapters', () => {
  beforeEach(() => {
    clearProviderCache();
    setDemoMode(false);
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    setDemoMode(false);
  });

  it('requests validated Open-Meteo conditions for a coordinate pair', async () => {
    const payload = {
      timezone: 'Europe/London',
      current: { time: '2026-12-14T10:00', temperature_2m: 9, apparent_temperature: 7, relative_humidity_2m: 80, wind_speed_10m: 12, precipitation: 0, weather_code: 3 },
      current_units: { temperature_2m: '°C', wind_speed_10m: 'km/h', precipitation: 'mm' },
      hourly: { time: ['2026-12-14T10:00'], temperature_2m: [9], precipitation_probability: [10], weather_code: [3] },
      daily: { time: ['2026-12-14'], weather_code: [3], temperature_2m_max: [10], temperature_2m_min: [5], precipitation_sum: [1], sunrise: ['2026-12-14T08:00'], sunset: ['2026-12-14T16:00'] },
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(payload));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getWeather(51.5, -0.12);

    expect(result.data.current.temperature_2m).toBe(9);
    expect(new URL(fetchMock.mock.calls[0]?.[0] as string).searchParams.get('latitude')).toBe('51.5');
    expect(() => getWeather(91, 0)).toThrowError(ProviderError);
    expect(() => getWeather(91, 0)).toThrow('Enter a valid latitude and longitude.');
  });

  it('normalizes Frankfurter rate rows and rejects malformed currency codes', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ date: '2026-12-11', base: 'EUR', quote: 'USD', rate: 1.17, providers: [{ key: 'ECB', date: '2026-12-11', rate: 1.17 }] }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getCurrencyRate('eur', 'usd');

    expect(result.data).toMatchObject({ base: 'EUR', quote: 'USD', rate: 1.17 });
    expect(result.data.providers?.[0]?.key).toBe('ECB');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.frankfurter.dev/v2/rate/EUR/USD?expand=providers');
    expect(() => getCurrencyRate('EURO', 'USD')).toThrowError(ProviderError);
    expect(() => getCurrencyRate('EURO', 'USD')).toThrow('Choose two valid currency codes.');
  });

  it('requests contributor metadata for Frankfurter tables and history', async () => {
    const row = { date: '2026-12-11', base: 'EUR', quote: 'USD', rate: 1.17, providers: [{ key: 'ECB', date: '2026-12-11', rate: 1.17 }] };
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse([row])));
    vi.stubGlobal('fetch', fetchMock);

    const table = await getCurrencyTable('EUR', ['USD']);
    const history = await getCurrencyHistory('EUR', 'USD', 30);

    expect(table.data[0]?.providers?.[0]?.key).toBe('ECB');
    expect(history.data).toMatchObject([row]);
    const tableUrl = new URL(fetchMock.mock.calls[0]?.[0] as string);
    const historyUrl = new URL(fetchMock.mock.calls[1]?.[0] as string);
    expect(tableUrl.searchParams.get('quotes')).toBe('USD');
    expect(tableUrl.searchParams.get('expand')).toBe('providers');
    expect(historyUrl.pathname).toBe('/v2/rates');
    expect(historyUrl.searchParams.get('from')).toMatch(/^2026-/);
    expect(historyUrl.searchParams.get('to')).toBeTruthy();
    expect(historyUrl.searchParams.get('quotes')).toBe('USD');
    expect(historyUrl.searchParams.get('expand')).toBe('providers');
  });

  it('maps USGS GeoJSON features into normalized earthquake events', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      type: 'FeatureCollection',
      features: [{
        id: 'us123',
        properties: { time: 1_797_000_000_000, mag: 4.8, place: '10 km NE of Example', tsunami: 1, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us123' },
        geometry: { coordinates: [-120.1, 38.2, 5.5] },
      }],
    }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getEarthquakes('24h', 2.5);

    expect(result.data).toEqual([{ id: 'us123', time: 1_797_000_000_000, magnitude: 4.8, place: '10 km NE of Example', depthKm: 5.5, latitude: 38.2, longitude: -120.1, tsunami: true, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us123' }]);
    expect(new URL(fetchMock.mock.calls[0]?.[0] as string).searchParams.get('minmagnitude')).toBe('2.5');
  });

  it('maps GDELT Context articles and sends the selected search window', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ articles: [{
      url: 'https://news.example/story',
      title: 'A real headline',
      seendate: '20261214T101500Z',
      domain: 'news.example',
      language: 'English',
      sourcecountry: 'United States',
      sentence: 'A matching sentence from the provider.',
    }] }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getNews('climate', 'all', '7d');

    expect(result.data[0]).toMatchObject({ title: 'A real headline', domain: 'news.example', context: 'A matching sentence from the provider.' });
    const requestUrl = new URL(fetchMock.mock.calls[0]?.[0] as string);
    expect(requestUrl.searchParams.get('query')).toBe('climate');
    expect(requestUrl.searchParams.get('timespan')).toBe('7d');
  });

  it('normalizes NASA APOD and Open-Meteo geocoding results', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse([{ date: '2026-12-14', title: 'The sky', permalink: 'https://apod.nasa.gov/apod/ap261214.html', media_type: 'image', explanation: 'A description', credit: '<a href="https://example.com/author">A. Author</a>', copyright: '<em>A. Author</em>', alt: 'Night sky', url: 'https://images.example/sky.jpg', hdurl: 'https://images.example/sky-hd.jpg' }]))
      .mockResolvedValueOnce(jsonResponse({ results: [{ id: 1, name: 'London', latitude: 51.5, longitude: -0.12, country: 'United Kingdom', country_code: 'GB', admin1: 'England', population: 8_900_000 }] }));
    vi.stubGlobal('fetch', fetchMock);

    const apod = await getApod('2026-12-14');
    const places = await searchPlaces('London');

    expect(apod.data).toMatchObject({ title: 'The sky', credit: 'A. Author', copyright: 'A. Author', mediaType: 'image' });
    expect(places.data[0]).toMatchObject({ name: 'London', countryCode: 'GB', latitude: 51.5, longitude: -0.12 });
  });

  it('resolves the NASA APOD image from hdurl instead of the article page url', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      date: '2026-12-16',
      title: 'LBN 777: the Baby Eagle Nebula',
      permalink: 'https://science.nasa.gov/image-article/apod-2026-december-16-lbn-777-the-baby-eagle-nebula/',
      media_type: 'image',
      explanation: 'A reflection nebula.',
      credit: '<a href="https://example.com">Nicola Bugin</a>',
      copyright: '<a href="https://example.com">Nicola Bugin</a>',
      alt: 'A dusty nebula.',
      url: 'https://science.nasa.gov/image-article/apod-2026-december-16-lbn-777-the-baby-eagle-nebula/',
      hdurl: 'https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2026/december/11499.png',
      basic_html: '<meta property="og:image" content="https://assets.science.nasa.gov/dynamicimage/11499.png?w=2042&#038;h=2741">',
    }));
    vi.stubGlobal('fetch', fetchMock);

    const apod = await getApod('2026-12-16');

    expect(apod.data?.mediaType).toBe('image');
    expect(apod.data?.url).toBe('https://assets.science.nasa.gov/content/dam/science/cds/apod/apod/2026/december/11499.png');
    expect(apod.data?.url).not.toBe(apod.data?.permalink);
    expect(apod.data?.hdUrl).toContain('11499.png');
  });

  it('extracts a direct video source for NASA APOD video entries', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      date: '2026-12-09',
      title: 'Gaia discovers potential exoplanets',
      permalink: 'https://science.nasa.gov/image-article/apod-2026-december-9-gaia/',
      media_type: 'video',
      explanation: 'A video entry.',
      url: 'https://science.nasa.gov/image-article/apod-2026-december-9-gaia/',
      hdurl: 'https://assets.science.nasa.gov/apod/thumbnail.jpg',
      basic_html: '<video controls><source src="https://assets.science.nasa.gov/apod/aurora.mp4" type="video/mp4"></video>',
    }));
    vi.stubGlobal('fetch', fetchMock);

    const apod = await getApod('2026-12-09');

    expect(apod.data?.mediaType).toBe('video');
    expect(apod.data?.videoUrl).toBe('https://assets.science.nasa.gov/apod/aurora.mp4');
    expect(apod.data?.thumbnailUrl).toContain('thumbnail.jpg');
    expect(apod.data?.url).toBe('https://assets.science.nasa.gov/apod/aurora.mp4');
  });

  it('normalizes Open-Meteo modeled air quality and keeps modeled values separate', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      timezone: 'Asia/Kolkata',
      current_units: { pm10: 'μg/m³', pm2_5: 'μg/m³', us_aqi: 'USAQI', ozone: 'μg/m³', nitrogen_dioxide: 'μg/m³' },
      current: { time: '2026-12-17T13:30', pm10: 37.4, pm2_5: 33.9, us_aqi: 121, ozone: 148, nitrogen_dioxide: 1.3 },
      hourly: {
        time: ['2026-12-16T12:00', '2026-12-17T12:00', '2026-12-17T13:00', '2026-12-17T14:00'],
        pm2_5: [20.1, 30.2, 33.9, 35.0],
        pm10: [30.1, 35.2, 37.4, 39.0],
      },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getAirQuality(17.384, 78.4867);

    expect(result.data.timezone).toBe('Asia/Kolkata');
    expect(result.data.current).toMatchObject({ pm25: 33.9, pm10: 37.4, usAqi: 121, ozone: 148, nitrogenDioxide: 1.3 });
    expect(result.data.series.length).toBe(3);
    expect(result.data.series.at(-1)).toEqual({ time: '2026-12-17T13:00', pm25: 33.9, pm10: 37.4 });
    const requestUrl = new URL(fetchMock.mock.calls[0]?.[0] as string);
    expect(requestUrl.hostname).toBe('air-quality-api.open-meteo.com');
    expect(requestUrl.searchParams.get('latitude')).toBe('17.384');
    expect(requestUrl.searchParams.get('timezone')).toBe('auto');
    expect(() => getAirQuality(91, 0)).toThrow('Enter a valid latitude and longitude.');
  });

  it('loads and normalizes the public country dataset, with flags and calling codes', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([
      {
        name: { common: 'India', official: 'Republic of India' },
        cca2: 'IN',
        cca3: 'IND',
        capital: ['New Delhi'],
        region: 'Asia',
        subregion: 'Southern Asia',
        population: 1_428_627_663,
        area: 3_287_263,
        languages: { hin: 'Hindi', eng: 'English' },
        currencies: { INR: { name: 'Indian rupee', symbol: '₹' } },
        timezones: ['UTC+05:30'],
        idd: { root: '+9', suffixes: ['1'] },
        borders: ['BGD', 'PAK'],
        latlng: [20, 77],
        flags: { png: 'https://flagcdn.com/w320/in.png' },
      },
    ]));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getCountries();

    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      cca2: 'IN',
      cca3: 'IND',
      name: 'India',
      officialName: 'Republic of India',
      capital: ['New Delhi'],
      region: 'Asia',
      population: 1_428_627_663,
      area: 3_287_263,
      languages: ['Hindi', 'English'],
      currencies: ['INR — Indian rupee'],
      borders: ['BGD', 'PAK'],
      coordinates: { latitude: 20, longitude: 77 },
      callingCodes: ['+91'],
      flag: '🇮🇳',
      flagUrl: 'https://flagcdn.com/w320/in.png',
    });
    expect(fetchMock.mock.calls[0]?.[0]).toContain('restcountries/restcountries@');
    expect(fetchMock.mock.calls[0]?.[0]).toContain('countriesV3.1.json');
  });

  it('serves built-in demo data without calling the network in demo mode', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    setDemoMode(true);

    const weather = await getWeather(17.385, 78.4867);
    const quakes = await getEarthquakes('24h', 4.5);
    const currency = await getCurrencyRate('EUR', 'USD');
    const news = await getNews('', 'all', '24h');
    const apod = await getApod('2026-12-16');
    const places = await searchPlaces('Hyderabad');
    const air = await getAirQuality(17.385, 78.4867);
    const countries = await getCountries();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(weather.demo).toBe(true);
    expect(weather.data.timezone).toBe('Asia/Kolkata');
    expect(quakes.data.every((event) => event.id.startsWith('demo-quake-'))).toBe(true);
    expect(currency.data.base).toBe('EUR');
    expect(news.data[0]?.domain).toBe('demo.atlaspulse.example');
    expect(apod.data?.url).toBe('/demo-apod.svg');
    expect(places.data[0]?.country).toBe('India');
    expect(places.data[0]?.timezone).toBe('Asia/Kolkata');
    expect(air.demo).toBe(true);
    expect(air.data.current.pm25).toBeGreaterThan(0);
    expect(countries.demo).toBe(true);
    expect(countries.data.length).toBeGreaterThan(0);
  });
});
