import { describe, expect, it } from 'vitest';
import { project, shortestDelta, wrapLon } from '@/components/globe/projection';
import { isLand } from '@/components/globe/landDots';

const CX = 200;
const CY = 200;
const R = 160;

describe('globe projection', () => {
  it('centres a location when the view is centred on it', () => {
    for (const [name, lat, lon] of [
      ['Hyderabad', 17.385, 78.4867],
      ['London', 51.5072, -0.1276],
      ['New York', 40.7128, -74.006],
      ['Tokyo', 35.6762, 139.6503],
      ['Sydney', -33.8688, 151.2093],
    ] as const) {
      const point = project(lat, lon, CX, CY, R, lon, lat);
      expect(point.x, name).toBeCloseTo(CX, 5);
      expect(point.y, name).toBeCloseTo(CY, 5);
      expect(point.z, name).toBeCloseTo(1, 5);
    }
  });

  it('places Hyderabad east and north of an Africa-centred view', () => {
    const point = project(17.385, 78.4867, CX, CY, R, 12, 18);
    expect(point.x).toBeGreaterThan(CX);
    expect(point.y).toBeLessThan(CY);
    expect(point.z).toBeGreaterThan(0);
  });

  it('keeps latitude order: swapping lat and lon gives a different point', () => {
    const correct = project(17.385, 78.4867, CX, CY, R, 12, 18);
    const swapped = project(78.4867, 17.385, CX, CY, R, 12, 18);
    expect(correct.x).not.toBeCloseTo(swapped.x, 1);
    expect(correct.y).not.toBeCloseTo(swapped.y, 1);
  });

  it('puts locations behind the globe at z <= 0', () => {
    const tokyo = project(35.6762, 139.6503, CX, CY, R, 12, 18);
    expect(tokyo.z).toBeLessThan(0);
  });

  it('wraps longitudes and picks the shortest flight path', () => {
    expect(wrapLon(190)).toBe(-170);
    expect(wrapLon(-190)).toBe(170);
    expect(shortestDelta(170, -170)).toBe(20);
    expect(shortestDelta(-170, 170)).toBe(-20);
  });
});

describe('land dot continents', () => {
  it.each([
    ['Hyderabad', 78.4867, 17.385],
    ['London', -0.1276, 51.5072],
    ['New York', -74.006, 40.7128],
    ['Tokyo', 139.6503, 35.6762],
    ['Sydney', 151.2093, -33.8688],
  ])('includes %s in the dot-matrix land mask', (_name, lon, lat) => {
    expect(isLand(lon, lat)).toBe(true);
  });

  it('excludes open ocean', () => {
    expect(isLand(-30, 0)).toBe(false);
  });
});
