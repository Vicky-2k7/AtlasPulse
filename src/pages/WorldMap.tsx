import { useCallback, useState } from 'react';
import { Layers, Map as MapIcon, MapPin, Plus, Star } from 'lucide-react';
import { MapCanvas } from '@/components/map/MapCanvas';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState } from '@/components/ui/States';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { hasCoordinates, useSavedLocations, type SavedLocation } from '@/features/saved/useSavedLocations';
import { coordsLabel, formatDateTime } from '@/lib/format';

export function WorldMap() {
  const { locations, add, update, remove, select, selectedId, defaultId, setDefault } = useSavedLocations();
  const [focus, setFocus] = useState<{ latitude: number; longitude: number } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SavedLocation | null>(null);

  const onSelect = useCallback(
    (place: SavedLocation) => {
      select(place.id);
      if (hasCoordinates(place)) setFocus({ latitude: place.latitude, longitude: place.longitude });
    },
    [select],
  );

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <MapIcon className="size-3.5" aria-hidden />
            Explore · World map
          </>
        }
        title="World map"
        description="An interactive base map with your tracked places. Earthquake and event overlays arrive with their providers in Phase 3."
        actions={
          <Button variant="primary" icon={<Plus className="size-3.5" aria-hidden />} onClick={openAdd}>
            Add a place
          </Button>
        }
        meta={
          <>
            <Badge tone="ok" dot>
              Base map live
            </Badge>
            <Badge tone="neutral">OpenStreetMap tiles · Leaflet</Badge>
            <span className="text-[10.5px] text-dim">
              Attribution shown on the map. Respect the tile usage policy.
            </span>
          </>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_310px]">
        <Card className="relative overflow-hidden">
          <MapCanvas
            places={locations}
            focus={focus}
            onSelect={onSelect}
            className="relative h-[480px] w-full lg:h-[620px]"
          />
          <div className="pointer-events-none absolute top-3 right-3 z-[500] flex flex-col items-end gap-2">
            <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-line bg-elev/95 px-2.5 py-1.5 shadow-panel backdrop-blur">
              <Layers className="size-3.5 text-accent" aria-hidden />
              <span className="text-[10.5px] text-muted">
                Markers: {locations.filter((place) => hasCoordinates(place)).length}
              </span>
            </div>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader
              title="Places on this map"
              subtitle="Click a place to fly to it"
              icon={<MapPin className="size-[15px]" aria-hidden />}
              action={
                <Button size="sm" variant="ghost" icon={<Plus className="size-3.5" aria-hidden />} onClick={openAdd}>
                  Add
                </Button>
              }
            />
            {locations.length === 0 ? (
              <EmptyState
                icon={<MapPin className="size-[18px]" aria-hidden />}
                title="The map has no markers"
                description="Add a place to see it here and on the dashboard."
                action={
                  <Button size="sm" variant="secondary" onClick={openAdd}>
                    Add a location
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {locations.map((place) => (
                  <li key={place.id} className={place.id === selectedId ? 'bg-surface-2/70' : undefined}>
                    <div className="flex items-start justify-between gap-2 px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelect(place)}
                        disabled={!hasCoordinates(place)}
                        className="min-w-0 flex-1 text-left disabled:cursor-not-allowed"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[12.5px] font-medium text-ink">{place.label}</span>
                          {place.id === defaultId ? (
                            <Star className="size-3 shrink-0 text-accent" aria-label="Default location" />
                          ) : null}
                        </span>
                        <span className="ap-numeric mt-0.5 block text-[10.5px] text-dim">
                          {hasCoordinates(place)
                            ? coordsLabel(place.latitude, place.longitude)
                            : 'Coordinates not set · cannot be placed'}
                        </span>
                      </button>
                      {place.id !== defaultId ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDefault(place.id)}
                          aria-label={`Set ${place.label} as default`}
                        >
                          Default
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(place.id)}
                        aria-label={`Remove ${place.label}`}
                      >
                        Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <CardFooter>
              <span className="text-[10.5px] text-dim">Markers use saved coordinates</span>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader title="Overlays" subtitle="Arrive with their providers" />
            <ul className="divide-y divide-line">
              {[
                ['Earthquake markers', 'USGS events, coloured by magnitude'],
                ['Weather points', 'Current conditions on saved places'],
                ['Air-quality stations', 'OpenAQ stations in the view'],
              ].map(([title, body]) => (
                <li key={title} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-ink">{title}</div>
                    <div className="mt-0.5 text-[10.5px] leading-relaxed text-dim">{body}</div>
                  </div>
                  <Badge tone="neutral">Phase 3</Badge>
                </li>
              ))}
            </ul>
            <CardFooter>
              <span className="text-[10.5px] text-dim">No fake event layers are drawn.</span>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader title="Geocoding" subtitle="Nominatim, subject to policy" />
            <p className="px-4 pt-3 text-[11px] leading-relaxed text-muted">
              Place-name search is limited to one request per second, cached for 24 hours. In Phase 1 you enter
              coordinates directly.
            </p>
            <div className="px-4 pt-2 pb-3 text-[10.5px] text-dim">
              Last map interaction: {formatDateTime(new Date())} (device time)
            </div>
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
    </Page>
  );
}
