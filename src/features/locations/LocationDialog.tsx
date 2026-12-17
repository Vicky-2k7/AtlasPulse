import { useCallback, useState } from 'react';
import { Check, Compass, Info, MapPin, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { searchPlaces, type PlaceCandidate } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { parseLocationForm } from '@/features/locations/locationForm';
import { useSavedLocations, type NewLocationInput, type SavedLocation } from '@/features/saved/useSavedLocations';

/** Add or edit a locally saved location, with optional real place-name lookup. */
export function LocationDialog({
  open,
  onClose,
  onSave,
  initial = null,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (input: NewLocationInput) => void;
  initial?: SavedLocation | null;
}) {
  if (!open) return null;
  return <LocationForm onClose={onClose} onSave={onSave} initial={initial} />;
}

function LocationForm({
  onClose,
  onSave,
  initial,
}: {
  onClose: () => void;
  onSave: (input: NewLocationInput) => void;
  initial: SavedLocation | null;
}) {
  const { locations } = useSavedLocations();
  const [values, setValues] = useState({
    label: initial?.label ?? '',
    placeName: initial?.placeName ?? '',
    latitude: initial?.latitude !== null && initial?.latitude !== undefined ? String(initial.latitude) : '',
    longitude: initial?.longitude !== null && initial?.longitude !== undefined ? String(initial.longitude) : '',
    note: initial?.note ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupInputError, setLookupInputError] = useState<string | null>(null);
  const loadPlaces = useCallback((signal: AbortSignal) => searchPlaces(lookupQuery, signal), [lookupQuery]);
  const placeSearch = useProviderData(
    lookupQuery ? `open-meteo-geocoding:${lookupQuery.toLocaleLowerCase()}` : null,
    loadPlaces,
  );

  const update = (key: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = parseLocationForm(values);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      return;
    }
    const duplicate = locations.find((place) => {
      if (place.id === initial?.id) return false;
      const sameCoords =
        parsed.value.latitude !== null &&
        parsed.value.longitude !== null &&
        place.latitude !== null &&
        place.longitude !== null &&
        Math.abs(place.latitude - parsed.value.latitude) < 0.0001 &&
        Math.abs(place.longitude - parsed.value.longitude) < 0.0001;
      const sameLabel = place.label.trim().toLowerCase() === parsed.value.label.toLowerCase();
      return sameCoords || sameLabel;
    });
    if (duplicate) {
      setErrors({
        label: `A saved location already exists: “${duplicate.label}”. Edit it instead, or use a different name.`,
      });
      return;
    }
    onSave(parsed.value);
    onClose();
  };

  const searchPlace = () => {
    const query = values.placeName.trim();
    if (query.length < 2) {
      setLookupInputError('Enter at least two characters to search for a place.');
      setLookupQuery('');
      return;
    }
    setLookupInputError(null);
    if (query.toLocaleLowerCase() === lookupQuery.toLocaleLowerCase()) placeSearch.refresh();
    else setLookupQuery(query);
  };

  const selectPlace = (place: PlaceCandidate) => {
    const label = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
    setValues((current) => ({
      ...current,
      label: current.label.trim() ? current.label : place.name,
      placeName: label,
      latitude: String(place.latitude),
      longitude: String(place.longitude),
    }));
    setErrors((current) => ({ ...current, latitude: undefined, longitude: undefined }));
    setLookupQuery('');
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={initial ? 'Edit location' : 'Add a location'}
      description="Saved in this browser. No account or API key is needed for this step."
      className="max-w-xl"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-md border border-line bg-surface-2/60 px-3 py-2.5">
          <div className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
            <span>
              Place-name search fills coordinates from Open-Meteo geocoding. Saved places stay in this browser; the
              search provider does not receive your note or display name.
            </span>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Display name" htmlFor="location-label" hint="Required" className="sm:col-span-2">
            <Input
              id="location-label"
              value={values.label}
              onChange={(event) => update('label', event.target.value)}
              placeholder="e.g. Lisbon — home"
              autoComplete="off"
              autoFocus
              aria-invalid={errors.label ? true : undefined}
              aria-describedby={errors.label ? 'location-label-error' : undefined}
            />
            {errors.label ? (
              <p id="location-label-error" role="alert" className="text-[11px] text-danger">
                {errors.label}
              </p>
            ) : null}
          </Field>

          <Field
            label="City or place"
            htmlFor="location-place"
            hint="Optional · search to fill coordinates"
            className="sm:col-span-2"
            help="Multiple places can share a name. Check the region, country and population before you choose. Geocoding is sent only when you press Search, and results are cached in memory for 24 hours."
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="location-place"
                value={values.placeName}
                onChange={(event) => {
                  update('placeName', event.target.value);
                  setLookupInputError(null);
                  setLookupQuery('');
                }}
                placeholder="e.g. Lisbon, Portugal"
                autoComplete="off"
                aria-invalid={errors.placeName || lookupInputError ? true : undefined}
                aria-describedby={lookupInputError ? 'location-search-error' : undefined}
              />
              <Button type="button" variant="secondary" onClick={searchPlace} disabled={placeSearch.status === 'loading'} icon={<Search className="size-3.5" aria-hidden />}>
                Search
              </Button>
            </div>
            {errors.placeName ? (
              <p role="alert" className="text-[11px] text-danger">
                {errors.placeName}
              </p>
            ) : null}
            {lookupInputError ? <p id="location-search-error" role="alert" className="text-[11px] text-danger">{lookupInputError}</p> : null}
            {lookupQuery ? (
              <div className="mt-2 rounded-md border border-line bg-surface/70">
                <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                  <span className="text-[10.5px] text-dim">Results for “{lookupQuery}” · Open-Meteo geocoding</span>
                  {placeSearch.stale ? <Badge tone="warn">Cached</Badge> : null}
                </div>
                {placeSearch.status === 'loading' ? <LoadingState label="Searching place names" rows={2} /> : null}
                {placeSearch.error ? <ErrorState code={placeSearch.error.code} description={placeSearch.error.message} onRetry={placeSearch.refresh} /> : null}
                {placeSearch.warning ? <p className="mx-3 mb-2 rounded border border-warn/30 bg-warn/10 px-2 py-1.5 text-[10.5px] text-warn">Using cached places: {placeSearch.warning}</p> : null}
                {placeSearch.status === 'ready' && placeSearch.data?.length === 0 ? (
                  <EmptyState icon={<MapPin className="size-4" aria-hidden />} title="No matching places" description="Try a longer city, region or country name." />
                ) : null}
                {placeSearch.data?.length ? (
                  <ul className="max-h-48 divide-y divide-line overflow-y-auto">
                    {placeSearch.data.map((place) => (
                      <li key={`${place.id}-${place.latitude}-${place.longitude}`}>
                        <button type="button" onClick={() => selectPlace(place)} className="w-full px-3 py-2.5 text-left transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none">
                          <span className="block text-[11.5px] font-medium text-ink">{[place.name, place.admin1, place.country].filter(Boolean).join(', ')}</span>
                          <span className="ap-numeric mt-0.5 block text-[10px] text-dim">{place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}{place.population ? ` · population ${place.population.toLocaleString('en')}` : ''}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </Field>

          <Field label="Latitude" htmlFor="location-lat" hint="-90 to 90" help="Decimal degrees, e.g. 38.7223">
            <Input
              id="location-lat"
              value={values.latitude}
              onChange={(event) => update('latitude', event.target.value)}
              placeholder="38.7223"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={errors.latitude ? true : undefined}
            />
            {errors.latitude ? (
              <p role="alert" className="text-[11px] text-danger">
                {errors.latitude}
              </p>
            ) : null}
          </Field>

          <Field label="Longitude" htmlFor="location-lon" hint="-180 to 180" help="Decimal degrees, e.g. -9.1393">
            <Input
              id="location-lon"
              value={values.longitude}
              onChange={(event) => update('longitude', event.target.value)}
              placeholder="-9.1393"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={errors.longitude ? true : undefined}
            />
            {errors.longitude ? (
              <p role="alert" className="text-[11px] text-danger">
                {errors.longitude}
              </p>
            ) : null}
          </Field>

          <Field label="Note" htmlFor="location-note" hint="Optional" className="sm:col-span-2">
            <Input
              id="location-note"
              value={values.note}
              onChange={(event) => update('note', event.target.value)}
              placeholder="Why this place matters"
              autoComplete="off"
            />
            {errors.note ? (
              <p role="alert" className="text-[11px] text-danger">
                {errors.note}
              </p>
            ) : null}
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-line px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] text-dim">
            <Compass className="size-3.5" aria-hidden />
            Tip: copy coordinates from the map page.
          </span>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] text-dim">
            <Check className="size-3.5" aria-hidden />
            Stored on this device
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {initial ? 'Save changes' : 'Save location'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
