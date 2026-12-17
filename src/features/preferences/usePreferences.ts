import { useCallback, useEffect, useState } from 'react';
import { readJSON, STORAGE_KEYS, writeJSON } from '@/lib/storage';

export interface Preferences {
  temperatureUnit: 'celsius' | 'fahrenheit';
  distanceUnit: 'km' | 'mi';
  showPhaseBadges: boolean;
  reducedData: boolean;
  /** When true, every provider adapter returns built-in demo data. */
  demoMode: boolean;
}

const DEFAULTS: Preferences = {
  temperatureUnit: 'celsius',
  distanceUnit: 'km',
  showPhaseBadges: true,
  reducedData: false,
  demoMode: false,
};

const EVENT = 'atlaspulse:preferences-changed';

function load(): Preferences {
  const stored = readJSON<Partial<Preferences>>(STORAGE_KEYS.preferences, {});
  return {
    ...DEFAULTS,
    ...stored,
    temperatureUnit: stored.temperatureUnit === 'fahrenheit' ? 'fahrenheit' : 'celsius',
    distanceUnit: stored.distanceUnit === 'mi' ? 'mi' : 'km',
    showPhaseBadges: stored.showPhaseBadges !== false,
    reducedData: stored.reducedData === true,
    demoMode: stored.demoMode === true,
  };
}

/** Preferences live on this device until accounts and the API arrive in Phase 2. */
export function usePreferences() {
  const [preferences, setPreferences] = useState<Preferences>(() => load());

  useEffect(() => {
    const sync = () => setPreferences(load());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = useCallback(<K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    const next = { ...load(), [key]: value };
    writeJSON(STORAGE_KEYS.preferences, next);
    window.dispatchEvent(new CustomEvent(EVENT));
  }, []);

  const reset = useCallback(() => {
    writeJSON(STORAGE_KEYS.preferences, DEFAULTS);
    window.dispatchEvent(new CustomEvent(EVENT));
  }, []);

  return { preferences, update, reset };
}

export function temperatureLabel(unit: Preferences['temperatureUnit']): string {
  return unit === 'celsius' ? '°C' : '°F';
}

export function distanceLabel(unit: Preferences['distanceUnit']): string {
  return unit === 'km' ? 'km' : 'mi';
}

export function formatDistance(kilometres: number, unit: Preferences['distanceUnit']): string {
  const value = unit === 'km' ? kilometres : kilometres * 0.621371;
  return `${value.toFixed(1)} ${distanceLabel(unit)}`;
}
