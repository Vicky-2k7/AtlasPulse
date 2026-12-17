import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layers, Map as MapIcon, MapPin, Plus, Star } from 'lucide-react';
import { MapCanvas } from '@/components/map/MapCanvas';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { Switch } from '@/components/ui/Switch';
import { getEarthquakes, type EarthquakeEvent } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { hasCoordinates, useSavedLocations, type SavedLocation } from '@/features/saved/useSavedLocations';
import { coordsLabel } from '@/lib/format';
import { usePreferences } from '@/features/preferences/usePreferences';

const EMPTY_EVENTS: readonly EarthquakeEvent[] = [];

export function WorldMap() {
  const { preferences } = usePreferences();
  const { locations, add, update, remove, select, selectedId, defaultId, setDefault } = useSavedLocations();
  const [searchParams, setSearchParams] = useSearchParams();
  const [focus, setFocus] = useState<{ latitude: number; longitude: number } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SavedLocation | null>(null);
  const showEarthquakes = searchParams.get('layer') === 'earthquakes';
  const loadEarthquakes = useCallback((signal: AbortSignal) => getEarthquakes('24h', 4.5, signal), []);
  const quakes = useProviderData(showEarthquakes ? 'usgs:map:24h:4.5' : null, loadEarthquakes);

  const setEarthquakeLayer = (enabled: boolean) => {
    const next = new URLSearchParams(searchParams);
    if (enabled) next.set('layer', 'earthquakes');
    else next.delete('layer');
    setSearchParams(next, { replace: true });
  };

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
        description="Explore your saved places alongside recent USGS earthquakes. Place markers are stored on this device; seismic events link to their original records."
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
            events={showEarthquakes ? quakes.data ?? EMPTY_EVENTS : EMPTY_EVENTS}
            focus={focus}
            onSelect={onSelect}
            distanceUnit={preferences.distanceUnit}
            className="relative h-[480px] w-full lg:h-[620px]"
          />
          <div className="pointer-events-none absolute top-3 right-3 z-[500] flex flex-col items-end gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2 rounded-md border border-line bg-elev/95 px-2.5 py-1.5 shadow-panel backdrop-blur">
              <Layers className="size-3.5 text-accent" aria-hidden />
              <span className="text-[10.5px] text-muted">Places: {locations.filter((place) => hasCoordinates(place)).length}</span>
              {showEarthquakes ? <span className="text-[10.5px] text-warn">Earthquakes: {quakes.data?.length ?? 0}</span> : null}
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
            <CardHeader title="Earthquake layer" subtitle="USGS · past 24 hours · magnitude 4.5+" />
            <div className="space-y-3 p-4">
              <Switch
                checked={showEarthquakes}
                onChange={setEarthquakeLayer}
                label="Show earthquake markers"
                description="Loads the current USGS event catalogue when enabled."
              />
              {!showEarthquakes ? <p className="text-[10.5px] leading-relaxed text-dim">Turn on the layer to request real USGS events. The selection is reflected in the map URL.</p> : null}
              {showEarthquakes && quakes.status === 'loading' ? <LoadingState label="Loading USGS map events" rows={2} /> : null}
              {showEarthquakes && quakes.error ? <ErrorState code={quakes.error.code} description={quakes.error.message} onRetry={quakes.refresh} /> : null}
              {showEarthquakes && quakes.status === 'ready' && quakes.data?.length === 0 ? <EmptyState title="No matching earthquakes" description="USGS returned no magnitude 4.5 or greater events in the past 24 hours." /> : null}
              {showEarthquakes && quakes.warning ? <p className="rounded border border-warn/30 bg-warn/10 px-3 py-2 text-[10.5px] text-warn">Using cached events: {quakes.warning}</p> : null}
              {showEarthquakes && quakes.data?.length ? <p className="text-[10.5px] text-muted">{quakes.data.length} USGS events shown. Marker size reflects magnitude.</p> : null}
            </div>
            <CardFooter>
              <SourceMeta provider="USGS FDSN event API" fetchedAt={showEarthquakes ? quakes.fetchedAt : null} stale={quakes.stale} demo={quakes.demo} showIcon={false} note={showEarthquakes ? (quakes.demo ? 'demo dataset' : '5 min memory cache') : 'Layer off'} />
              <span className="text-[10px] text-dim">Amber markers · teal markers are saved places</span>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader title="Place search" subtitle="Open-Meteo geocoding" />
            <p className="px-4 pt-3 text-[11px] leading-relaxed text-muted">
              Search a city when adding a saved place to fill its coordinates. Requests are explicit and cached for 24 hours.
            </p>
            <div className="px-4 pt-2 pb-3 text-[10.5px] text-dim">
              Coordinate search is independent of the OpenStreetMap tile service.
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
