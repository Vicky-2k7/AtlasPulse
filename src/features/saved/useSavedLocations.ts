import { useCallback, useEffect, useState } from 'react';
import { readJSON, STORAGE_KEYS, writeJSON } from '@/lib/storage';

/**
 * Central saved-location store. Every page (dashboard, globe, map, weather,
 * air quality, personal dashboard, saved locations) reads and writes the same
 * localStorage record, so one selected place is used everywhere.
 *
 * The record shape is versioned so a later server persistence layer can be
 * added without touching the pages.
 */

export interface SavedLocation {
  id: string;
  /** Display name chosen by the user. */
  label: string;
  /** Resolved place name (city, region, country) chosen from geocoding. */
  placeName?: string;
  latitude: number | null;
  longitude: number | null;
  note?: string;
  /** IANA timezone returned by the geocoder, when available. */
  timezone?: string;
  country?: string;
  countryCode?: string;
  admin1?: string;
  population?: number | null;
  createdAt: number;
}

export interface LocationState {
  version: 2;
  items: SavedLocation[];
  defaultId: string | null;
  selectedId: string | null;
}

export interface NewLocationInput {
  label: string;
  placeName?: string;
  latitude?: number | null;
  longitude?: number | null;
  note?: string;
  timezone?: string;
  country?: string;
  countryCode?: string;
  admin1?: string;
  population?: number | null;
}

const EVENT = 'atlaspulse:locations-changed';
const EMPTY: LocationState = { version: 2, items: [], defaultId: null, selectedId: null };

function cleanText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.replace(/\s+/g, ' ').trim().slice(0, max);
  return trimmed.length > 0 ? trimmed : undefined;
}

function cleanCoordinate(value: unknown, limit: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit ? value : null;
}

function optionalMetadata(input: Pick<NewLocationInput, 'timezone' | 'country' | 'countryCode' | 'admin1' | 'population'>) {
  return {
    ...(cleanText(input.timezone, 64) ? { timezone: cleanText(input.timezone, 64) } : {}),
    ...(cleanText(input.country, 80) ? { country: cleanText(input.country, 80) } : {}),
    ...(cleanText(input.countryCode, 2) ? { countryCode: cleanText(input.countryCode, 2) } : {}),
    ...(cleanText(input.admin1, 80) ? { admin1: cleanText(input.admin1, 80) } : {}),
    ...(typeof input.population === 'number' && Number.isFinite(input.population)
      ? { population: input.population }
      : {}),
  };
}

function sanitiseLocation(raw: unknown): SavedLocation | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const candidate = raw as Record<string, unknown>;
  const id = typeof candidate['id'] === 'string' && candidate['id'].length > 0 ? candidate['id'] : null;
  const label = cleanText(candidate['label'], 48);
  if (!id || !label) return null;

  const latitude = cleanCoordinate(candidate['latitude'], 90);
  const longitude = cleanCoordinate(candidate['longitude'], 180);
  const hasPair = latitude !== null && longitude !== null;

  return {
    id,
    label,
    ...(cleanText(candidate['placeName'], 80) ? { placeName: cleanText(candidate['placeName'], 80) } : {}),
    latitude: hasPair ? latitude : null,
    longitude: hasPair ? longitude : null,
    ...(cleanText(candidate['note'], 120) ? { note: cleanText(candidate['note'], 120) } : {}),
    ...optionalMetadata({
      timezone: cleanText(candidate['timezone'], 64),
      country: cleanText(candidate['country'], 80),
      countryCode: cleanText(candidate['countryCode'], 2),
      admin1: cleanText(candidate['admin1'], 80),
      population: typeof candidate['population'] === 'number' && Number.isFinite(candidate['population'])
        ? candidate['population']
        : undefined,
    }),
    createdAt: typeof candidate['createdAt'] === 'number' ? candidate['createdAt'] : 0,
  };
}

function normalise(raw: unknown): LocationState {
  const legacyItems = Array.isArray(raw) ? raw : null;
  const record = !Array.isArray(raw) && typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : null;
  const rawItems = legacyItems ?? (Array.isArray(record?.['items']) ? (record['items'] as unknown[]) : []);

  const items = rawItems
    .map(sanitiseLocation)
    .filter((item): item is SavedLocation => item !== null)
    .filter((item, index, all) => all.findIndex((other) => other.id === item.id) === index);

  const fallbackId = items[0]?.id ?? null;
  const defaultId = typeof record?.['defaultId'] === 'string' && items.some((item) => item.id === record['defaultId'])
    ? record['defaultId']
    : fallbackId;
  const selectedId = typeof record?.['selectedId'] === 'string' && items.some((item) => item.id === record['selectedId'])
    ? record['selectedId']
    : (defaultId ?? fallbackId);

  return { version: 2, items, defaultId, selectedId };
}

function load(): LocationState {
  return normalise(readJSON<unknown>(STORAGE_KEYS.savedLocations, null));
}

function persist(next: LocationState): void {
  writeJSON(STORAGE_KEYS.savedLocations, next);
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function isValidCoordinate(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/** Narrow a location to one that carries a usable coordinate pair. */
export function hasCoordinates(
  location: SavedLocation | null | undefined,
): location is SavedLocation & { latitude: number; longitude: number } {
  return (
    !!location &&
    typeof location.latitude === 'number' &&
    typeof location.longitude === 'number' &&
    isValidCoordinate(location.latitude, location.longitude)
  );
}

export function useSavedLocations() {
  const [state, setState] = useState<LocationState>(() => load());

  useEffect(() => {
    const sync = () => setState(load());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const add = useCallback((input: NewLocationInput): SavedLocation => {
    const next: SavedLocation = {
      id: crypto.randomUUID(),
      label: input.label.replace(/\s+/g, ' ').trim(),
      ...(input.placeName?.trim() ? { placeName: input.placeName.trim() } : {}),
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      ...optionalMetadata(input),
      createdAt: Date.now(),
    };
    const current = load();
    persist({
      version: 2,
      items: [...current.items, next],
      defaultId: current.defaultId ?? next.id,
      selectedId: next.id,
    });
    return next;
  }, []);

  const remove = useCallback((id: string) => {
    const current = load();
    const items = current.items.filter((item) => item.id !== id);
    persist({
      version: 2,
      items,
      defaultId: current.defaultId === id ? (items[0]?.id ?? null) : current.defaultId,
      selectedId: current.selectedId === id ? (items[0]?.id ?? null) : current.selectedId,
    });
  }, []);

  const update = useCallback((id: string, input: NewLocationInput) => {
    const current = load();
    if (!current.items.some((item) => item.id === id)) return;
    const metadata = optionalMetadata(input);
    persist({
      ...current,
      items: current.items.map((item) =>
        item.id === id
          ? {
              ...item,
              label: input.label.replace(/\s+/g, ' ').trim(),
              ...(input.placeName?.trim() ? { placeName: input.placeName.trim() } : { placeName: undefined }),
              latitude: input.latitude ?? null,
              longitude: input.longitude ?? null,
              ...(input.note?.trim() ? { note: input.note.trim() } : { note: undefined }),
              timezone: metadata.timezone,
              country: metadata.country,
              countryCode: metadata.countryCode,
              admin1: metadata.admin1,
              ...(metadata.population !== undefined ? { population: metadata.population } : { population: undefined }),
            }
          : item,
      ),
    });
  }, []);

  const select = useCallback((id: string) => {
    const current = load();
    if (!current.items.some((item) => item.id === id)) return;
    persist({ ...current, selectedId: id });
  }, []);

  const setDefault = useCallback((id: string) => {
    const current = load();
    if (!current.items.some((item) => item.id === id)) return;
    persist({ ...current, defaultId: id });
  }, []);

  const clear = useCallback(() => {
    persist({ ...EMPTY, items: [] });
  }, []);

  const selected = state.items.find((item) => item.id === state.selectedId) ?? null;
  const defaultLocation = state.items.find((item) => item.id === state.defaultId) ?? null;

  return {
    locations: state.items,
    selected,
    selectedId: state.selectedId,
    defaultLocation,
    defaultId: state.defaultId,
    add,
    update,
    remove,
    select,
    setDefault,
    clear,
  };
}
