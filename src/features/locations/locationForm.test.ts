import { describe, expect, it } from 'vitest';
import { parseLocationForm } from '@/features/locations/locationForm';

const base = { label: 'Lisbon', placeName: '', latitude: '', longitude: '', note: '' };

describe('parseLocationForm', () => {
  it('accepts a name without coordinates', () => {
    const result = parseLocationForm(base);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.label).toBe('Lisbon');
      expect(result.value.latitude).toBeNull();
      expect(result.value.longitude).toBeNull();
    }
  });

  it('accepts a valid coordinate pair', () => {
    const result = parseLocationForm({ ...base, latitude: '38.7223', longitude: '-9.1393' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.latitude).toBeCloseTo(38.7223);
      expect(result.value.longitude).toBeCloseTo(-9.1393);
    }
  });

  it('requires both coordinates when one is given', () => {
    const result = parseLocationForm({ ...base, latitude: '38.7' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.longitude).toBeTruthy();
  });

  it('rejects out-of-range values', () => {
    const result = parseLocationForm({ ...base, latitude: '120', longitude: '0' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.latitude).toMatch(/between -90 and 90/);
  });

  it('rejects a non-numeric coordinate', () => {
    const result = parseLocationForm({ ...base, latitude: 'north', longitude: '0' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.latitude).toBeTruthy();
  });

  it('rejects a short display name', () => {
    const result = parseLocationForm({ ...base, label: 'A' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.label).toBeTruthy();
  });

  it('normalises whitespace and empty optional fields', () => {
    const result = parseLocationForm({
      label: '  New   York ',
      placeName: '  ',
      latitude: '40.7',
      longitude: ' -74 ',
      note: '',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.label).toBe('New York');
      expect(result.value.placeName).toBeUndefined();
      expect(result.value.note).toBeUndefined();
      expect(result.value.longitude).toBeCloseTo(-74);
    }
  });
});
