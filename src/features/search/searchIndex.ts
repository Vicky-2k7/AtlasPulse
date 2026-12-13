import { ALL_NAV_ITEMS, type NavItem } from '@/data/nav';
import type { SavedLocation } from '@/features/saved/useSavedLocations';

export type SearchResultKind = 'page' | 'place';

export interface SearchResult {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  to: string;
  item?: NavItem;
}

function score(text: string, query: string): number {
  const value = text.toLowerCase();
  if (value === query) return 100;
  if (value.startsWith(query)) return 70;
  if (value.includes(query)) return 40;
  return 0;
}

/**
 * Phase 1 search covers what exists locally: routes, and places the user saved
 * on this device. Provider search (countries, cities, news) arrives in Phase 3.
 */
export function searchLocal(query: string, savedLocations: SavedLocation[]): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return [];

  const pages: (SearchResult & { rank: number })[] = ALL_NAV_ITEMS.map((item) => {
    const rank = Math.max(
      score(item.label, q),
      score(item.description, q) * 0.8,
      ...item.keywords.map((keyword) => score(keyword, q) * 0.9),
    );
    return {
      id: `page:${item.to}`,
      kind: 'page' as const,
      title: item.label,
      subtitle: item.description,
      to: item.to,
      item,
      rank,
    };
  }).filter((result) => result.rank > 0);

  const places: (SearchResult & { rank: number })[] = savedLocations
    .map((place) => ({
      id: `place:${place.id}`,
      kind: 'place' as const,
      title: place.label,
      subtitle: `${
        place.latitude !== null && place.longitude !== null
          ? `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}`
          : 'Coordinates not set'
      } · saved on this device`,
      to: '/saved',
      rank: Math.max(score(place.label, q), score(place.note ?? '', q) * 0.8, score(place.placeName ?? '', q) * 0.7),
    }))
    .filter((result) => result.rank > 0);

  return [...pages, ...places]
    .sort((a, b) => b.rank - a.rank || a.title.localeCompare(b.title))
    .slice(0, 12)
    .map(({ rank: _rank, ...rest }) => rest);
}
