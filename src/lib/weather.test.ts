import { describe, expect, it } from 'vitest';
import { weatherCodeLabel } from '@/lib/weather';

describe('weatherCodeLabel', () => {
  it('maps WMO weather codes to readable conditions', () => {
    expect(weatherCodeLabel(0)).toBe('Clear sky');
    expect(weatherCodeLabel(3)).toBe('Overcast');
    expect(weatherCodeLabel(95)).toBe('Thunderstorm');
  });

  it('does not guess when a code is unknown', () => {
    expect(weatherCodeLabel(-1)).toBe('Conditions unavailable');
  });
});
