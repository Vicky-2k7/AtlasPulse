/**
 * Pure validation for the add-location form. Keeping it separate makes it easy
 * to test and to reuse if a second entry point appears.
 */

export interface LocationFormValues {
  label: string;
  placeName: string;
  latitude: string;
  longitude: string;
  note: string;
}

export interface ParsedLocation {
  label: string;
  placeName?: string;
  latitude: number | null;
  longitude: number | null;
  note?: string;
}

export type LocationParseResult =
  | { ok: true; value: ParsedLocation }
  | { ok: false; errors: Partial<Record<keyof LocationFormValues, string>> };

export function parseLocationForm(values: LocationFormValues): LocationParseResult {
  const errors: Partial<Record<keyof LocationFormValues, string>> = {};
  const label = values.label.replace(/\s+/g, ' ').trim();
  const placeName = values.placeName.replace(/\s+/g, ' ').trim();
  const latitudeText = values.latitude.trim();
  const longitudeText = values.longitude.trim();
  const note = values.note.trim();

  if (label.length < 2) errors.label = 'Enter a display name with at least 2 characters.';
  else if (label.length > 48) errors.label = 'Keep the display name under 48 characters.';

  if (placeName.length > 80) errors.placeName = 'Keep the place name under 80 characters.';

  let latitude: number | null = null;
  let longitude: number | null = null;

  if (latitudeText.length === 0 && longitudeText.length === 0) {
    // A named place without coordinates is allowed; the user is told what it
    // can and cannot do until geocoding exists.
  } else if (latitudeText.length === 0 || longitudeText.length === 0) {
    if (latitudeText.length === 0) errors.latitude = 'Add a latitude, or clear both fields.';
    if (longitudeText.length === 0) errors.longitude = 'Add a longitude, or clear both fields.';
  } else {
    const lat = Number(latitudeText.replace(',', '.'));
    const lon = Number(longitudeText.replace(',', '.'));
    if (!Number.isFinite(lat)) errors.latitude = 'Latitude must be a number.';
    else if (lat < -90 || lat > 90) errors.latitude = 'Latitude must be between -90 and 90.';
    if (!Number.isFinite(lon)) errors.longitude = 'Longitude must be a number.';
    else if (lon < -180 || lon > 180) errors.longitude = 'Longitude must be between -180 and 180.';

    if (!errors.latitude && !errors.longitude) {
      latitude = lat;
      longitude = lon;
    }
  }

  if (note.length > 120) errors.note = 'Keep the note under 120 characters.';

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      label,
      ...(placeName ? { placeName } : {}),
      latitude,
      longitude,
      ...(note ? { note } : {}),
    },
  };
}
