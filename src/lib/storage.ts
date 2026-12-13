/**
 * Safe localStorage helpers. The app must not crash in private mode or when
 * storage is disabled, so every read and write is guarded.
 */

export const STORAGE_KEYS = {
  theme: 'atlaspulse.theme',
  savedLocations: 'atlaspulse.saved-locations',
  recentSearches: 'atlaspulse.recent-searches',
  preferences: 'atlaspulse.preferences',
  dashboardWidgets: 'atlaspulse.dashboard-widgets',
} as const;

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the UI keeps working in memory */
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
