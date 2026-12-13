import { useState } from 'react';
import { Check, Compass, Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { parseLocationForm } from '@/features/locations/locationForm';
import type { NewLocationInput, SavedLocation } from '@/features/saved/useSavedLocations';

/**
 * Add or edit a location. Works without any provider key: saving a location is
 * a local operation. Automatic city lookup is not available yet, so coordinates
 * are entered by hand or left empty.
 */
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
  const [values, setValues] = useState({
    label: initial?.label ?? '',
    placeName: initial?.placeName ?? '',
    latitude: initial?.latitude !== null && initial?.latitude !== undefined ? String(initial.latitude) : '',
    longitude: initial?.longitude !== null && initial?.longitude !== undefined ? String(initial.longitude) : '',
    note: initial?.note ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});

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
    onSave(parsed.value);
    onClose();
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
              Saving a place, resolving a city name and fetching station readings are separate steps. Automatic city
              lookup is not available yet, so add coordinates yourself for map and weather panels.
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
            hint="Optional"
            className="sm:col-span-2"
            help="Stored as text only. It is not geocoded in Phase 1."
          >
            <Input
              id="location-place"
              value={values.placeName}
              onChange={(event) => update('placeName', event.target.value)}
              placeholder="e.g. Lisbon, Portugal"
              autoComplete="off"
              aria-invalid={errors.placeName ? true : undefined}
            />
            {errors.placeName ? (
              <p role="alert" className="text-[11px] text-danger">
                {errors.placeName}
              </p>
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
