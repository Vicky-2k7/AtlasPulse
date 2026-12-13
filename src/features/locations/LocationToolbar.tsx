import { Link } from 'react-router-dom';
import { Check, MapPin, Plus, Settings2, Star } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { hasCoordinates, type SavedLocation } from '@/features/saved/useSavedLocations';
import { cn } from '@/lib/cn';

/**
 * Reusable location bar: current selection, change, add, manage.
 * Used by the air-quality and weather explorers so the flow is identical.
 */
export function LocationToolbar({
  locations,
  selectedId,
  defaultId,
  onSelect,
  onAdd,
  manageHref = '/saved',
  label = 'Location',
  className,
}: {
  locations: SavedLocation[];
  selectedId: string | null;
  defaultId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  manageHref?: string;
  label?: string;
  className?: string;
}) {
  if (locations.length === 0) {
    return (
      <div
        className={cn(
          'flex flex-col gap-3 rounded-lg border border-dashed border-line-strong bg-surface/60 p-3.5 sm:flex-row sm:items-center sm:justify-between',
          className,
        )}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-8 items-center justify-center rounded border border-line bg-surface-2 text-dim">
            <MapPin className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-[12.5px] font-medium text-ink">No location yet</p>
            <p className="mt-0.5 text-[11px] text-dim">
              Add a place to use as the centre for this explorer. It is saved in this browser.
            </p>
          </div>
        </div>
        <Button variant="primary" icon={<Plus className="size-3.5" aria-hidden />} onClick={onAdd}>
          Add location
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-line bg-surface p-3 md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 sm:max-w-[340px]">
          <label htmlFor="location-toolbar-select" className="mb-1.5 block text-[11.5px] font-medium text-muted">
            {label}
          </label>
          <div className="relative">
            <select
              id="location-toolbar-select"
              value={selectedId ?? ''}
              onChange={(event) => onSelect(event.target.value)}
              className="h-9 w-full cursor-pointer appearance-none rounded-md border border-line bg-elev pr-8 pl-2.5 text-[13px] text-ink transition-colors hover:border-line-strong focus:border-accent/60 focus:outline-none"
            >
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.label}
                  {location.id === defaultId ? ' (default)' : ''}
                  {hasCoordinates(location) ? ` · ${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}` : ''}
                </option>
              ))}
            </select>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-dim"
              aria-hidden
            >
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div className="text-[10.5px] leading-relaxed text-dim sm:pb-2">
          <span className="inline-flex items-center gap-1">
            <Check className="size-3 text-accent" aria-hidden />
            {locations.length} saved
          </span>
          <span className="mx-1.5 text-line-strong" aria-hidden>
            ·
          </span>
          <span>{defaultId === selectedId ? 'default place' : 'not the default'}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon={<Plus className="size-3.5" aria-hidden />} onClick={onAdd}>
          Add location
        </Button>
        <Link
          to={manageHref}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-transparent px-2.5 text-[12px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <Settings2 className="size-3.5" aria-hidden />
          Manage
        </Link>
      </div>
    </div>
  );
}

/** Compact summary of the current selection, with its default state. */
export function LocationSummary({
  location,
  isDefault,
  className,
}: {
  location: SavedLocation;
  isDefault: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2 text-[11px] text-dim', className)}>
      <span className="inline-flex items-center gap-1.5 text-muted">
        <MapPin className="size-3.5" aria-hidden />
        {location.label}
      </span>
      {location.placeName ? <span>{location.placeName}</span> : null}
      {hasCoordinates(location) ? (
        <span className="ap-numeric">
          {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
        </span>
      ) : (
        <Badge tone="warn">Coordinates not set</Badge>
      )}
      {isDefault ? (
        <Badge tone="accent">
          <Star className="size-2.5" aria-hidden />
          Default
        </Badge>
      ) : null}
    </div>
  );
}
