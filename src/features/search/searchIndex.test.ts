import { describe, expect, it } from 'vitest';
import { searchLocal } from '@/features/search/searchIndex';
import type { SavedLocation } from '@/features/saved/useSavedLocations';

const places: SavedLocation[] = [
  { id: 'p1', label: 'Lisbon', latitude: 38.72, longitude: -9.14, createdAt: 1 },
];

describe('searchLocal', () => {
  it('returns nothing for an empty query', () => {
    expect(searchLocal('   ', places)).toEqual([]);
  });

  it('finds a page by its label', () => {
    const results = searchLocal('weather', places);
    expect(results.some((result) => result.to === '/weather' && result.kind === 'page')).toBe(true);
  });

  it('finds a page by a keyword that is not in the label', () => {
    const results = searchLocal('gdelt', places);
    expect(results.some((result) => result.to === '/news')).toBe(true);
  });

  it('finds a saved place', () => {
    const results = searchLocal('lisbon', places);
    expect(results[0]).toMatchObject({ kind: 'place', to: '/saved' });
  });

  it('returns an empty list for text that matches nothing', () => {
    expect(searchLocal('zzzz-no-match', places)).toEqual([]);
  });

  it('caps the result count', () => {
    expect(searchLocal('a', places).length).toBeLessThanOrEqual(12);
  });
});
