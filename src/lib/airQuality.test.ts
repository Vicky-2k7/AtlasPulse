import { describe, expect, it } from 'vitest';
import { aqiCategory } from '@/lib/airQuality';

describe('aqiCategory', () => {
  it('maps US AQI values to the US EPA categories', () => {
    expect(aqiCategory(0)?.label).toBe('Good');
    expect(aqiCategory(50)?.label).toBe('Good');
    expect(aqiCategory(75)?.label).toBe('Moderate');
    expect(aqiCategory(121)?.label).toBe('Unhealthy for sensitive groups');
    expect(aqiCategory(175)?.label).toBe('Unhealthy');
    expect(aqiCategory(250)?.label).toBe('Very unhealthy');
    expect(aqiCategory(400)?.label).toBe('Hazardous');
  });

  it('returns null when no provider value exists', () => {
    expect(aqiCategory(null)).toBeNull();
    expect(aqiCategory(undefined)).toBeNull();
    expect(aqiCategory(Number.NaN)).toBeNull();
  });
});
