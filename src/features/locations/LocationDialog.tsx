import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Compass, Info, Loader2, MapPin, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { searchPlaces, type PlaceCandidate } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { parseLocationForm } from '@/features/locations/locationForm';
import { useSavedLocations, type NewLocationInput, type SavedLocation } from '@/features/saved/useSavedLocations';

const DEBOUNCE_MS = 300;

interface PlaceDetails {
  timezone?: string;
  country?: string;
  countryCode?: string;
  admin1?: string;
  population?: number | null;
}

function placeLabel(place: PlaceCandidate): string {
  return [place.name, place.admin1, place.country].filter(Boolean).join(', ');
}

function samePlace(a: SavedLocation, place: PlaceCandidate): boolean {
  return (
    a.latitude !== null &&
    a.longitude !== null &&
    Math.abs(a.latitude - place.latitude) < 0.0001 &&
    Math.abs(a.longitude - place.longitude) < 0.0001
  );
}

/** Add or edit a locally saved location, with live geocoding suggestions. */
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
  return (
    <LocationForm
      onClose={onClose}
      onSave={onSave}
      initial={initial}
      key={initial?.id ?? 'new'}
    />
  );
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
  const [details, setDetails] = useState<PlaceDetails>({
    ...(initial?.timezone ? { timezone: initial.timezone } : {}),
    ...(initial?.country ? { country: initial.country } : {}),
    ...(initial?.countryCode ? { countryCode: initial.countryCode } : {}),
    ...(initial?.admin1 ? { admin1: initial.admin1 } : {}),
    ...(initial?.population !== undefined && initial?.population !== null ? { population: initial.population } : {}),
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});
  const [lookupInputError, setLookupInputError] = useState<string | null>(null);
  // Text typed into the city search box. `debouncedQuery` drives the request.
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!suggestionsOpen) return;
    const trimmed = query.trim();
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed.length >= 2 ? trimmed : '');
      setActiveIndex(-1);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query, suggestionsOpen]);

  const loadPlaces = useCallback((signal: AbortSignal) => searchPlaces(debouncedQuery, signal), [debouncedQuery]);
  const placeSearch = useProviderData(
    debouncedQuery.length >= 2 ? `open-meteo-geocoding:${debouncedQuery.toLocaleLowerCase()}` : null,
    loadPlaces,
  );

  const results = useMemo(() => placeSearch.data ?? [], [placeSearch.data]);
  const showResults = suggestionsOpen && debouncedQuery.length >= 2;
  const tooShort = suggestionsOpen && query.trim().length > 0 && query.trim().length < 2;

  useEffect(() => {
    if (activeIndex < 0) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-active="true"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const update = (key: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    if (key === 'latitude' || key === 'longitude') setDetails({});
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
    onSave({ ...parsed.value, ...details });
    onClose();
  };

  const selectPlace = (place: PlaceCandidate) => {
    const label = placeLabel(place);
    setValues((current) => ({
      ...current,
      label: current.label.trim() ? current.label : place.name,
      placeName: label,
      latitude: String(place.latitude),
      longitude: String(place.longitude),
    }));
    setDetails({
      ...(place.timezone ? { timezone: place.timezone } : {}),
      ...(place.country ? { country: place.country } : {}),
      ...(place.countryCode ? { countryCode: place.countryCode } : {}),
      ...(place.admin1 ? { admin1: place.admin1 } : {}),
      ...(place.population !== null ? { population: place.population } : {}),
    });
    setErrors((current) => ({ ...current, placeName: undefined, latitude: undefined, longitude: undefined }));
    setLookupInputError(null);
    setQuery(label);
    setDebouncedQuery('');
    setSuggestionsOpen(false);
    setActiveIndex(-1);
  };

  const submitManualSearch = () => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      if (trimmed.length > 0) setLookupInputError('Enter at least two characters to search for a place.');
      return;
    }
    setLookupInputError(null);
    setSuggestionsOpen(true);
    if (trimmed === debouncedQuery) placeSearch.refresh();
    else setDebouncedQuery(trimmed);
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (!showResults || results.length === 0) return;
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      if (!showResults || results.length === 0) return;
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter') {
      const chosen = showResults && activeIndex >= 0 ? results[activeIndex] : showResults ? results[0] : undefined;
      if (chosen) {
        event.preventDefault();
        selectPlace(chosen);
      }
    } else if (event.key === 'Escape') {
      if (showResults) {
        event.preventDefault();
        event.stopPropagation();
        setSuggestionsOpen(false);
        setActiveIndex(-1);
      }
    }
  };

  const loading = showResults && placeSearch.status === 'loading';

  return (
    <Dialog
      open
      onClose={onClose}
      title={initial ? 'Edit location' : 'Add a location'}
      description="Saved in this browser. Place search uses public Open-Meteo geocoding and needs no key."
      className="max-w-xl"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-md border border-line bg-surface-2/60 px-3 py-2.5">
          <div className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
            <span>
              Type a city name to see matching places with their region and country. Choose one to fill latitude,
              longitude and timezone. The search provider does not receive your note or display name.
            </span>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Display name" htmlFor="location-label" hint="Required" className="sm:col-span-2">
            <Input
              id="location-label"
              value={values.label}
              onChange={(event) => update('label', event.target.value)}
              placeholder="e.g. Hyderabad — home"
              autoComplete="off"
              autoFocus
              data-autofocus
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
            hint="Search to fill coordinates"
            className="sm:col-span-2"
            help="Suggestions appear as you type (300 ms debounce), with keyboard navigation: ↑ ↓ to move, Enter to choose, Esc to hide. Results are cached in memory for 24 hours."
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="location-place"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSuggestionsOpen(true);
                  setLookupInputError(null);
                  setActiveIndex(-1);
                }}
                onKeyDown={onSearchKeyDown}
                placeholder="Start typing a city, e.g. Hyderabad"
                autoComplete="off"
                role="combobox"
                aria-expanded={showResults}
                aria-controls="location-suggestions"
                aria-autocomplete="list"
                aria-activedescendant={activeIndex >= 0 ? `location-option-${activeIndex}` : undefined}
                aria-invalid={errors.placeName || lookupInputError ? true : undefined}
                aria-describedby={lookupInputError ? 'location-search-error' : undefined}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={submitManualSearch}
                disabled={loading}
                icon={loading ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Search className="size-3.5" aria-hidden />}
              >
                Search
              </Button>
            </div>
            {values.placeName && !showResults ? (
              <p className="text-[11px] text-muted">
                Selected place: <span className="text-ink">{values.placeName}</span>
                {details.timezone ? ` · timezone ${details.timezone}` : ''}
              </p>
            ) : null}
            {errors.placeName ? (
              <p role="alert" className="text-[11px] text-danger">
                {errors.placeName}
              </p>
            ) : null}
            {tooShort ? (
              <p className="text-[11px] text-dim">Keep typing — enter at least 2 characters to see suggestions.</p>
            ) : null}
            {lookupInputError ? (
              <p id="location-search-error" role="alert" className="text-[11px] text-danger">
                {lookupInputError}
              </p>
            ) : null}
            {showResults ? (
              <div className="mt-2 rounded-md border border-line bg-surface/70">
                <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                  <span className="text-[10.5px] text-dim">
                    Places matching “{debouncedQuery || query.trim()}” · Open-Meteo geocoding
                  </span>
                  {placeSearch.stale ? <Badge tone="warn">Cached</Badge> : null}
                </div>
                {placeSearch.status === 'loading' ? <LoadingState label="Searching place names" rows={2} /> : null}
                {placeSearch.error ? (
                  <ErrorState
                    code={placeSearch.error.code}
                    description={placeSearch.error.message}
                    onRetry={placeSearch.refresh}
                  />
                ) : null}
                {placeSearch.warning ? (
                  <p className="mx-3 mb-2 rounded border border-warn/30 bg-warn/10 px-2 py-1.5 text-[10.5px] text-warn">
                    Using cached places: {placeSearch.warning}
                  </p>
                ) : null}
                {placeSearch.status === 'ready' && results.length === 0 ? (
                  <EmptyState
                    icon={<MapPin className="size-4" aria-hidden />}
                    title="No matching places"
                    description="Try a longer city, region or country name, or enter coordinates manually below."
                  />
                ) : null}
                {results.length > 0 ? (
                  <ul
                    id="location-suggestions"
                    ref={listRef}
                    role="listbox"
                    aria-label="Place suggestions"
                    className="max-h-56 divide-y divide-line overflow-y-auto"
                  >
                    {results.map((place, index) => {
                      const label = placeLabel(place);
                      const alreadySaved = locations.some((saved) => samePlace(saved, place) || saved.label === place.name);
                      return (
                        <li key={`${place.id}-${place.latitude}-${place.longitude}`}>
                          <button
                            type="button"
                            id={`location-option-${index}`}
                            role="option"
                            aria-selected={index === activeIndex}
                            data-active={index === activeIndex ? 'true' : undefined}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => selectPlace(place)}
                            className={`w-full px-3 py-2.5 text-left transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none ${
                              index === activeIndex ? 'bg-surface-2' : ''
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              <span className="block text-[11.5px] font-medium text-ink">{label}</span>
                              {alreadySaved ? <Badge tone="warn">Saved</Badge> : null}
                            </span>
                            <span className="ap-numeric mt-0.5 block text-[10px] text-dim">
                              {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
                              {place.timezone ? ` · ${place.timezone}` : ''}
                              {place.population ? ` · population ${place.population.toLocaleString('en')}` : ''}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </Field>

          <Field label="Latitude" htmlFor="location-lat" hint="-90 to 90" help="Decimal degrees, e.g. 17.3841">
            <Input
              id="location-lat"
              value={values.latitude}
              onChange={(event) => update('latitude', event.target.value)}
              placeholder="17.3841"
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

          <Field label="Longitude" htmlFor="location-lon" hint="-180 to 180" help="Decimal degrees, e.g. 78.4867">
            <Input
              id="location-lon"
              value={values.longitude}
              onChange={(event) => update('longitude', event.target.value)}
              placeholder="78.4867"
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

        {details.timezone || details.country ? (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface-2/50 px-3 py-2 text-[10.5px] text-muted">
            {details.country ? <Badge tone="neutral">{details.countryCode ? `${details.countryCode} · ` : ''}{details.country}</Badge> : null}
            {details.timezone ? <Badge tone="ok">Timezone: {details.timezone}</Badge> : null}
            {details.population ? <span>Population {details.population.toLocaleString('en')}</span> : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-line px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] text-dim">
            <Compass className="size-3.5" aria-hidden />
            Coordinates are optional for advanced manual entry.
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
