import { beforeEach, describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { formatDistance, usePreferences } from '@/features/preferences/usePreferences';

describe('usePreferences', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('formats earthquake depth in the selected distance unit', () => {
    expect(formatDistance(10, 'km')).toBe('10.0 km');
    expect(formatDistance(10, 'mi')).toBe('6.2 mi');
  });

  it('persists preference changes and shares them across hook instances', () => {
    const first = renderHook(() => usePreferences());
    const second = renderHook(() => usePreferences());

    act(() => {
      first.result.current.update('distanceUnit', 'mi');
      first.result.current.update('showPhaseBadges', false);
      first.result.current.update('reducedData', true);
    });

    expect(second.result.current.preferences).toMatchObject({
      distanceUnit: 'mi',
      showPhaseBadges: false,
      reducedData: true,
    });
    expect(JSON.parse(window.localStorage.getItem('atlaspulse.preferences') ?? '{}')).toMatchObject({
      distanceUnit: 'mi',
      showPhaseBadges: false,
      reducedData: true,
    });
  });
});
