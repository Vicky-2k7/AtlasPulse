import { beforeEach, describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { isValidCoordinate, useSavedLocations } from '@/features/saved/useSavedLocations';

describe('useSavedLocations', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('rejects coordinates outside the valid range', () => {
    expect(isValidCoordinate(0, 0)).toBe(true);
    expect(isValidCoordinate(91, 0)).toBe(false);
    expect(isValidCoordinate(0, -181)).toBe(false);
    expect(isValidCoordinate(Number.NaN, 0)).toBe(false);
  });

  it('adds and lists a location', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'Oslo', latitude: 59.91, longitude: 10.75 });
    });
    expect(result.current.locations).toHaveLength(1);
    expect(result.current.locations[0]?.label).toBe('Oslo');
  });

  it('removes a location', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'Oslo', latitude: 59.91, longitude: 10.75 });
    });
    const id = result.current.locations[0]?.id;
    expect(id).toBeDefined();
    act(() => {
      if (id) result.current.remove(id);
    });
    expect(result.current.locations).toHaveLength(0);
  });

  it('selects a new location and makes it the first default', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'Oslo', latitude: 59.91, longitude: 10.75 });
    });
    expect(result.current.selected?.label).toBe('Oslo');
    expect(result.current.defaultLocation?.label).toBe('Oslo');

    act(() => {
      result.current.add({ label: 'Bergen', latitude: 60.39, longitude: 5.32 });
    });
    expect(result.current.selected?.label).toBe('Bergen');
    expect(result.current.defaultLocation?.label).toBe('Oslo');
  });

  it('switches selection and default without losing order', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'A', latitude: 1, longitude: 1 });
      result.current.add({ label: 'B', latitude: 2, longitude: 2 });
    });
    const first = result.current.locations.find((item) => item.label === 'A');
    expect(first).toBeDefined();
    act(() => {
      if (first) {
        result.current.select(first.id);
        result.current.setDefault(first.id);
      }
    });
    expect(result.current.selected?.label).toBe('A');
    expect(result.current.defaultLocation?.label).toBe('A');
    expect(result.current.locations.map((item) => item.label)).toEqual(['A', 'B']);
  });

  it('stores a location without coordinates', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'Name only', placeName: 'Somewhere' });
    });
    expect(result.current.locations[0]?.latitude).toBeNull();
    expect(result.current.locations[0]?.placeName).toBe('Somewhere');
  });

  it('moves the selection when the selected location is removed', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'Keep', latitude: 1, longitude: 1 });
      result.current.add({ label: 'Drop', latitude: 2, longitude: 2 });
    });
    const drop = result.current.locations.find((item) => item.label === 'Drop');
    expect(drop).toBeDefined();
    act(() => {
      if (drop) result.current.remove(drop.id);
    });
    expect(result.current.selected?.label).toBe('Keep');
    expect(result.current.defaultLocation?.label).toBe('Keep');
  });

  it('reads the legacy array format', () => {
    window.localStorage.setItem(
      'atlaspulse.saved-locations',
      JSON.stringify([{ id: 'x1', label: 'Legacy', latitude: 10, longitude: 20, createdAt: 1 }]),
    );
    const { result } = renderHook(() => useSavedLocations());
    expect(result.current.locations).toHaveLength(1);
    expect(result.current.selected?.label).toBe('Legacy');
    expect(result.current.defaultLocation?.label).toBe('Legacy');
  });

  it('updates a saved location in place', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'Rename me', latitude: 1, longitude: 1 });
    });
    const target = result.current.locations[0];
    expect(target).toBeDefined();
    act(() => {
      if (target) result.current.update(target.id, { label: 'Renamed', latitude: 3, longitude: 4 });
    });
    expect(result.current.locations).toHaveLength(1);
    expect(result.current.locations[0]?.label).toBe('Renamed');
    expect(result.current.locations[0]?.id).toBe(target?.id);
    expect(result.current.locations[0]?.latitude).toBe(3);
  });

  it('clears every location', () => {
    const { result } = renderHook(() => useSavedLocations());
    act(() => {
      result.current.add({ label: 'A', latitude: 1, longitude: 1 });
      result.current.add({ label: 'B', latitude: 2, longitude: 2 });
    });
    expect(result.current.locations).toHaveLength(2);
    act(() => {
      result.current.clear();
    });
    expect(result.current.locations).toHaveLength(0);
  });
});
