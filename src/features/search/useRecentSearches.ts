import { useCallback, useState } from 'react';
import { readJSON, STORAGE_KEYS, writeJSON } from '@/lib/storage';

const MAX = 6;

export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>(() => {
    const value = readJSON<unknown>(STORAGE_KEYS.recentSearches, []);
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, MAX) : [];
  });

  const remember = useCallback((query: string) => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setRecent((current) => {
      const next = [trimmed, ...current.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, MAX);
      writeJSON(STORAGE_KEYS.recentSearches, next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setRecent([]);
    writeJSON(STORAGE_KEYS.recentSearches, []);
  }, []);

  return { recent, remember, clear };
}
