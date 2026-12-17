import { useCallback } from 'react';
import {
  getAirQuality,
  getApod,
  getCountries,
  getCurrencyRate,
  getEarthquakes,
  getNews,
  getWeather,
} from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';

export function useDashboardData(coordinates: { latitude: number; longitude: number } | null) {
  const weatherKey = coordinates ? `weather:${coordinates.latitude}:${coordinates.longitude}` : null;
  const loadWeather = useCallback(
    (signal: AbortSignal) => getWeather(coordinates?.latitude ?? 0, coordinates?.longitude ?? 0, signal),
    [coordinates?.latitude, coordinates?.longitude],
  );
  const weather = useProviderData(weatherKey, loadWeather);

  const airKey = coordinates ? `open-meteo-air:${coordinates.latitude}:${coordinates.longitude}` : null;
  const loadAir = useCallback(
    (signal: AbortSignal) => getAirQuality(coordinates?.latitude ?? 0, coordinates?.longitude ?? 0, signal),
    [coordinates?.latitude, coordinates?.longitude],
  );
  const air = useProviderData(airKey, loadAir);

  const countries = useProviderData('countries:all', useCallback((signal: AbortSignal) => getCountries(signal), []));
  const quakes = useProviderData('usgs:24h:4.5', useCallback((signal: AbortSignal) => getEarthquakes('24h', 4.5, signal), []));
  const currency = useProviderData('currency-rate:EUR:USD', useCallback((signal: AbortSignal) => getCurrencyRate('EUR', 'USD', signal), []));
  const news = useProviderData('gdelt::all:24h', useCallback((signal: AbortSignal) => getNews('', 'all', '24h', signal), []));
  const apodDate = new Date().toISOString().slice(0, 10);
  const space = useProviderData(`nasa-apod:${apodDate}`, useCallback((signal: AbortSignal) => getApod(apodDate, signal), [apodDate]));

  return { weather, air, countries, quakes, currency, news, space };
}
