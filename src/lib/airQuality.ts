/**
 * US EPA AQI category for a US AQI value. Open-Meteo returns `us_aqi` as a
 * modeled value from the CAMS global air-quality model. AtlasPulse shows the
 * category only when the provider supplies the AQI value; it never invents one.
 */
export interface AqiCategory {
  label: string;
  tone: 'ok' | 'warn' | 'danger' | 'accent' | 'neutral';
}

export function aqiCategory(value: number | null | undefined): AqiCategory | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value <= 50) return { label: 'Good', tone: 'ok' };
  if (value <= 100) return { label: 'Moderate', tone: 'warn' };
  if (value <= 150) return { label: 'Unhealthy for sensitive groups', tone: 'warn' };
  if (value <= 200) return { label: 'Unhealthy', tone: 'danger' };
  if (value <= 300) return { label: 'Very unhealthy', tone: 'danger' };
  return { label: 'Hazardous', tone: 'danger' };
}
