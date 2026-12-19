import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Map as MapIcon, MapPin, Pencil, Plus, Search, Star, Trash2, Wind } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { hasCoordinates, useSavedLocations, type SavedLocation } from '@/features/saved/useSavedLocations';
import { coordsLabel, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';

export function SavedLocations() {
  const { locations, selectedId, defaultId, add, update, remove, select, setDefault, clear } = useSavedLocations();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SavedLocation | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) return [...locations].reverse();
    return locations.filter(
      (place) =>
        place.label.toLowerCase().includes(query) ||
        (place.placeName ?? '').toLowerCase().includes(query) ||
        (place.note ?? '').toLowerCase().includes(query),
    );
  }, [filter, locations]);

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (place: SavedLocation) => {
    setEditing(place);
    setDialogOpen(true);
  };

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <MapPin className="size-3.5" aria-hidden />
            Account · Saved locations
          </>
        }
        title="Saved locations"
        description="The places you track. Coordinates drive weather, air quality and map views across every page. Places are stored in this browser."
        actions={
          <>
            <Link to="/map" className={buttonClasses('secondary', 'md')}>
              <MapIcon className="size-3.5" aria-hidden />
              View on map
            </Link>
            <Button variant="primary" icon={<Plus className="size-3.5" aria-hidden />} onClick={openAdd}>
              Add location
            </Button>
          </>
        }
        meta={
          <>
            <Badge tone="neutral">{locations.length} saved</Badge>
            <Badge tone="accent">
              <Star className="size-2.5" aria-hidden />
              {locations.find((place) => place.id === defaultId)?.label ?? 'No default'}
            </Badge>
            <span className="text-[10.5px] text-dim">Saved on this device · no key needed</span>
          </>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader
            title="Your places"
            subtitle="Newest first · select a place to use across the app"
            action={
              <div className="relative">
                <Input
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  placeholder="Filter places"
                  aria-label="Filter saved places"
                  className="h-8 w-[190px] pl-7 text-[12px]"
                />
                <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-dim" aria-hidden />
              </div>
            }
          />
          {locations.length === 0 ? (
            <EmptyState
              icon={<MapPin className="size-[18px]" aria-hidden />}
              title="No saved locations"
              description="Add a place with a display name and optional coordinates. The weather, air-quality and map pages use it straight away."
              action={
                <Button variant="primary" size="sm" onClick={openAdd}>
                  Add your first location
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="size-[18px]" aria-hidden />}
              title="No place matches that filter"
              description={`Nothing contains “${filter.trim()}”. Clear the filter to see all ${locations.length} places.`}
              action={
                <Button size="sm" variant="secondary" onClick={() => setFilter('')}>
                  Clear filter
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {filtered.map((place) => {
                const isSelected = place.id === selectedId;
                const isDefault = place.id === defaultId;
                return (
                  <li
                    key={place.id}
                    className={cn(
                      'flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-start sm:justify-between',
                      isSelected && 'bg-surface-2/40',
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded border',
                          isSelected
                            ? 'border-accent/40 bg-accent-soft text-accent-strong'
                            : 'border-line bg-surface-2 text-dim',
                        )}
                      >
                        <MapPin className="size-3.5" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-[13px] font-medium text-ink">{place.label}</span>
                          {isDefault ? <Badge tone="accent">Default</Badge> : null}
                          {isSelected ? <Badge tone="ok">Selected</Badge> : null}
                        </div>
                        <div className="ap-numeric mt-0.5 text-[10.5px] text-dim">
                          {hasCoordinates(place)
                            ? `${coordsLabel(place.latitude, place.longitude)} · ${place.latitude.toFixed(3)}, ${place.longitude.toFixed(3)}`
                            : 'Coordinates not set · station and weather panels need them'}
                        </div>
                        {place.placeName ? <div className="mt-0.5 truncate text-[11px] text-muted">{place.placeName}</div> : null}
                        {place.timezone || place.country ? (
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-dim">
                            {place.country ? <span>{place.countryCode ? `${place.countryCode} · ` : ''}{place.country}</span> : null}
                            {place.timezone ? <span className="ap-numeric">{place.timezone}</span> : null}
                          </div>
                        ) : null}
                        {place.note ? <div className="mt-0.5 truncate text-[11px] text-dim">{place.note}</div> : null}
                        <div className="mt-0.5 text-[10px] text-dim">Added {formatDateTime(place.createdAt)}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pl-11 sm:justify-end sm:pl-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Check className="size-3.5" aria-hidden />}
                        onClick={() => select(place.id)}
                        disabled={isSelected}
                        aria-label={`Use ${place.label}`}
                      >
                        {isSelected ? 'In use' : 'Use'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Star className="size-3.5" aria-hidden />}
                        onClick={() => setDefault(place.id)}
                        disabled={isDefault}
                        aria-label={`Set ${place.label} as default`}
                      >
                        Default
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Pencil className="size-3.5" aria-hidden />}
                        onClick={() => openEdit(place)}
                        aria-label={`Edit ${place.label}`}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(place.id)}
                        aria-label={`Remove ${place.label}`}
                        icon={<Trash2 className="size-3.5" aria-hidden />}
                      >
                        Remove
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <CardFooter className="flex-wrap">
            <SourceMeta provider="This device" fetchedAt={null} showIcon={false} note="localStorage · not synced" />
            <div className="flex items-center gap-1.5">
              <Link to="/air" className={buttonClasses('ghost', 'sm')}>
                <Wind className="size-3.5" aria-hidden />
                Air quality
              </Link>
              {locations.length > 0 ? (
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 className="size-3.5" aria-hidden />}
                  onClick={() => setConfirmClear(true)}
                >
                  Remove all
                </Button>
              ) : null}
            </div>
          </CardFooter>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="How places work" subtitle="Three separate steps" />
            <ul className="divide-y divide-line text-[11px] leading-relaxed">
              {[
                ['Saved place', 'Works now, on this device. No key.'],
                ['City lookup', 'Live Open-Meteo suggestions fill coordinates and timezone after you choose a result.'],
                ['Live readings', 'Weather and modeled air quality use public Open-Meteo data. OpenAQ ground stations need a server key.'],
              ].map(([title, body]) => (
                <li key={title} className="px-4 py-3">
                  <div className="text-[11.5px] font-medium text-ink">{title}</div>
                  <div className="mt-0.5 text-dim">{body}</div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Selection" subtitle="Used by the explorers" />
            <div className="space-y-2 px-4 pt-3 pb-4 text-[11.5px] leading-relaxed text-muted">
              <p>The selected place is the one the weather and air-quality pages open with.</p>
              <p>The default place is used by new panels and the map.</p>
            </div>
            <CardFooter>
              <span className="text-[10.5px] text-dim">Saved in this browser</span>
            </CardFooter>
          </Card>
        </aside>
      </div>

      <LocationDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        initial={editing}
        onSave={(input) => {
          if (editing) update(editing.id, input);
          else add(input);
        }}
      />

      <Dialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Remove all saved locations?"
        description="This removes every place from this browser. It cannot be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmClear(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                clear();
                setConfirmClear(false);
              }}
            >
              Remove all
            </Button>
          </>
        }
      >
        <p className="text-[12px] leading-relaxed text-muted">
          {locations.length} place{locations.length === 1 ? '' : 's'} will be deleted. The weather, air-quality and map
          pages will then have no location until you add one.
        </p>
      </Dialog>
    </Page>
  );
}
