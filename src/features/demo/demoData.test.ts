import { describe, expect, it } from 'vitest';
import {
  DEMO_CITIES,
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

describe('demo dataset', () => {
  it('produces deterministic weather with a valid local timezone', () => {
    const first = demoWeather(17.385, 78.4867);
    const second = demoWeather(17.385, 78.4867);
    expect(first.timezone).toBe('Asia/Kolkata');
    expect(first.current.temperature_2m).toBe(second.current.temperature_2m);
    expect(first.hourly.time).toHaveLength(24);
    expect(first.daily.time).toHaveLength(7);
    expect(first.daily.temperature_2m_max.length).toBe(7);
  });

  it('provides a full set of demo cities, including Hyderabad in India', () => {
    expect(DEMO_CITIES.some((city) => city.name === 'Hyderabad' && city.timezone === 'Asia/Kolkata')).toBe(true);
  });

  it('returns Hyderabad, India first and the Pakistan namesake second', () => {
    const places = demoPlaces('Hyderabad');
    expect(places.length).toBeGreaterThanOrEqual(2);
    expect(places[0]).toMatchObject({ name: 'Hyderabad', country: 'India', admin1: 'Telangana' });
    expect(places[1]).toMatchObject({ name: 'Hyderabad', country: 'Pakistan' });
    expect(places[0]?.latitude).toBeCloseTo(17.38405, 4);
    expect(places[0]?.longitude).toBeCloseTo(78.45636, 4);
  });

  it('rejects a one-character place query', () => {
    expect(demoPlaces('H')).toEqual([]);
  });

  it('provides reference rates and a 30-day history', () => {
    const rate = demoCurrencyRate('EUR', 'USD');
    expect(rate.base).toBe('EUR');
    expect(rate.quote).toBe('USD');
    expect(rate.rate).toBeCloseTo(1 / 0.92, 4);
    const table = demoCurrencyTable('EUR', ['USD', 'GBP', 'EUR']);
    expect(table.map((row) => row.quote)).toEqual(['USD', 'GBP']);
    const history = demoCurrencyHistory('EUR', 'USD', 30);
    expect(history).toHaveLength(30);
    const firstDate = history[0]?.date ?? '';
    const lastDate = history[29]?.date ?? '';
    expect(firstDate < lastDate).toBe(true);
  });

  it('filters demo earthquakes by magnitude and window', () => {
    const all = demoEarthquakes('24h', 0);
    expect(all.length).toBe(5);
    expect(all.every((event) => event.id.startsWith('demo-quake-'))).toBe(true);
    expect(demoEarthquakes('24h', 6).length).toBe(1);
    expect(demoEarthquakes('24h', 6)[0]?.magnitude).toBe(6.1);
  });

  it('returns sample news, space media and air readings', () => {
    const news = demoNews();
    expect(news.length).toBeGreaterThan(0);
    expect(news.every((article) => article.url.startsWith('https://example.com/atlaspulse-demo/'))).toBe(true);
    const apod = demoApod();
    expect(apod.mediaType).toBe('image');
    expect(apod.url).toBe('/demo-apod.svg');
    const air = demoAirQuality(17.385, 78.4867);
    expect(air.station).toMatch(/Hyderabad/);
    expect(air.series).toHaveLength(24);
    expect(air.pm10).toBeGreaterThan(air.pm25);
  });
});
