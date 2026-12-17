import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Info, MapPin, Plus, Radio, Wind } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { Metric, SourceMeta } from '@/components/ui/Provenance';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { SeriesChart } from '@/components/ui/SeriesChart';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { LocationToolbar } from '@/features/locations/LocationToolbar';
import { hasCoordinates, useSavedLocations, type SavedLocation } from '@/features/saved/useSavedLocations';
import { usePreferences } from '@/features/preferences/usePreferences';
import { demoAirQuality, type DemoAirReading } from '@/features/demo/demoData';
import { airStationsEndpoint, getAirQuality, getAirStations, type AirQualityData } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { coordsLabel, DASH, formatDateTime, formatNumber, formatRelative } from '@/lib/format';
import { aqiCategory } from '@/lib/airQuality';
import { cn } from '@/lib/cn';

const SEARCH_RADIUS_KM = 25;

const INTERPRETATION = [
  'Modeled estimates come from the CAMS global air-quality model through Open-Meteo. They are not ground-station readings.',
  'Ground-station measurements come from OpenAQ and need a server-side API key.',
  'Values are micrograms per cubic metre; the US AQI category uses the provider value and is not calculated locally.',
  'A reading older than 24 hours is shown as delayed, not as current.',
  'If no station is close enough, the panel says so. It never estimates a station reading.',
] as const;

export function AirQuality() {
  const { locations, selected, selectedId, defaultId, add, update, select } = useSavedLocations();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SavedLocation | null>(null);
  const { preferences } = usePreferences();
  const withCoords = selected ? hasCoordinates(selected) : false;
  const demo = preferences.demoMode && selected && hasCoordinates(selected)
    ? demoAirQuality(selected.latitude, selected.longitude)
    : null;

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (location: SavedLocation) => {
    setEditing(location);
    setDialogOpen(true);
  };

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Wind className="size-3.5" aria-hidden />
            Explore · Air quality
          </>
        }
        title="Air-quality explorer"
        description="PM2.5 and PM10 readings for your selected place. Modeled estimates are separated from ground-station measurements, and each source is named."
        actions={
          <>
            <Link to="/saved" className={buttonClasses('secondary', 'md')}>
              Manage locations
            </Link>
            <Button variant="primary" icon={<Plus className="size-3.5" aria-hidden />} onClick={openAdd}>
              Add location
            </Button>
          </>
        }
        meta={
          <>
            <Badge tone="neutral">Open-Meteo Air Quality · CAMS</Badge>
            <Badge tone={preferences.demoMode ? 'accent' : 'ok'} dot>
              {preferences.demoMode ? 'Demo dataset' : 'Modeled estimates live'}
            </Badge>
            {selected ? (
              <Badge tone="accent" dot>
                {selected.label}
              </Badge>
            ) : (
              <Badge tone="neutral">No location selected</Badge>
            )}
            <span className="text-[10.5px] text-dim">Station measurements need an OpenAQ server key</span>
          </>
        }
      />

      {locations.length > 0 ? (
        <LocationToolbar
          locations={locations}
          selectedId={selectedId}
          defaultId={defaultId}
          onSelect={select}
          onAdd={openAdd}
        />
      ) : null}

      {!selected ? (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
          <Card>
            <EmptyState
              icon={<MapPin className="size-[18px]" aria-hidden />}
              title="Add a location to start"
              description="Air quality is measured around a place. Save a place with coordinates and this explorer loads modeled estimates straight away. No API key is needed for that step."
              action={
                <Button variant="primary" icon={<Plus className="size-3.5" aria-hidden />} onClick={openAdd}>
                  Add your first location
                </Button>
              }
            />
            <div className="grid gap-px border-t border-line bg-line sm:grid-cols-3">
              {[
                ['1. Save a place', 'Search a city; coordinates and timezone fill automatically.'],
                ['2. Read modeled estimates', 'Live now from Open-Meteo Air Quality (CAMS model).'],
                ['3. Compare stations', 'Optional OpenAQ ground stations need a server key.'],
              ].map(([title, body]) => (
                <div key={title} className="bg-surface px-4 py-3">
                  <div className="text-[11.5px] font-medium text-ink">{title}</div>
                  <div className="mt-0.5 text-[10.5px] leading-relaxed text-dim">{body}</div>
                </div>
              ))}
            </div>
          </Card>
          <aside className="space-y-4">
            <DataChainCard />
          </aside>
        </div>
      ) : !withCoords ? (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
          <Card>
            <EmptyState
              icon={<MapPin className="size-[18px]" aria-hidden />}
              title="This location has no coordinates"
              description={`“${selected.label}” is saved, but air quality needs a latitude and longitude. Edit the place and search its city name, or enter coordinates directly.`}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button variant="primary" onClick={() => openEdit(selected)}>
                    Add coordinates
                  </Button>
                  <Button variant="ghost" onClick={openAdd}>
                    Add another location
                  </Button>
                </div>
              }
            />
            <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5">
              <SourceMeta provider="This device" fetchedAt={null} showIcon={false} note="location saved" />
              <Link to="/saved" className="text-[11px] text-accent-strong hover:text-accent">
                Manage locations
              </Link>
            </div>
          </Card>
          <aside className="space-y-4">
            <DataChainCard />
          </aside>
        </div>
      ) : demo ? (
        <DemoAirView selected={selected} air={demo} onEdit={() => openEdit(selected)} />
      ) : (
        <LiveAirView selected={selected} onEdit={() => openEdit(selected)} />
      )}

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

function LiveAirView({ selected, onEdit }: { selected: SavedLocation; onEdit: () => void }) {
  const latitude = selected.latitude as number;
  const longitude = selected.longitude as number;
  const loadAir = useCallback((signal: AbortSignal) => getAirQuality(latitude, longitude, signal), [latitude, longitude]);
  const air = useProviderData(`open-meteo-air:${latitude}:${longitude}`, loadAir);
  const stationsEnabled = airStationsEndpoint().length > 0;
  const loadStations = useCallback((signal: AbortSignal) => getAirStations(latitude, longitude, signal), [latitude, longitude]);
  const stations = useProviderData(stationsEnabled ? `openaq-air:${latitude}:${longitude}` : null, loadStations);
  const data = air.data;
  const current = data?.current;
  const aqi = aqiCategory(current?.usAqi);
  const labels = data?.series.map((point) => point.time.slice(11, 16)) ?? [];

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Card>
          <CardHeader
            title={selected.label}
            subtitle={selected.placeName ?? coordsLabel(latitude, longitude)}
            icon={<MapPin className="size-[15px]" aria-hidden />}
            action={
              <Badge tone={air.status === 'error' ? 'danger' : air.demo ? 'accent' : 'ok'} dot>
                {air.status === 'error' ? 'Estimate unavailable' : air.stale ? 'Cached estimate' : air.demo ? 'Demo data' : 'Modeled estimate'}
              </Badge>
            }
          />
          {air.status === 'loading' ? <LoadingState label="Loading modeled air quality" rows={2} /> : null}
          {air.error ? (
            <ErrorState code={air.error.code} description={air.error.message} onRetry={air.refresh} />
          ) : null}
          {air.warning ? (
            <p className="mx-4 mb-3 rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-[11px] text-warn">
              Showing cached estimate because the latest request failed: {air.warning}
            </p>
          ) : null}
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {[
              { label: 'US AQI (provider)', value: current?.usAqi !== null && current?.usAqi !== undefined ? formatNumber(current.usAqi, 0) : DASH },
              { label: 'AQI category', value: aqi ? aqi.label : DASH },
              { label: 'Model timezone', value: data?.timezone || selected.timezone || DASH },
            ].map((cell) => (
              <div key={cell.label} className="bg-surface px-4 py-3.5">
                <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{cell.label}</div>
                <div className="mt-1.5 truncate text-[13px] leading-tight text-ink">{cell.value}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 border-t border-line px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="ap-numeric text-[10.5px] text-dim">
              {coordsLabel(latitude, longitude)}
              {data?.timezone ? ` · ${data.timezone}` : ''}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="ghost" onClick={onEdit}>
                Edit location
              </Button>
              <Link to="/map" className={buttonClasses('secondary', 'sm')}>
                Open map
                <ArrowUpRight className="size-3" aria-hidden />
              </Link>
            </div>
          </div>
        </Card>

        <div className="rounded-md border border-accent/25 bg-accent-soft/30 px-3 py-2 text-[11px] leading-relaxed text-muted">
          <strong className="font-medium text-ink">Modeled estimate, not a station measurement.</strong> These values come
          from the CAMS global air-quality model via Open-Meteo. Ground-station readings from OpenAQ are shown separately
          below when the server route is configured.
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <PollutantCard
            name="PM2.5"
            note="Fine particles"
            value={current?.pm25 ?? null}
            unit={data?.units.pm25 ?? 'µg/m³'}
            loading={air.status === 'loading'}
            provider="Open-Meteo Air Quality · CAMS"
            fetchedAt={air.fetchedAt}
            stale={air.stale}
          />
          <PollutantCard
            name="PM10"
            note="Coarse particles"
            value={current?.pm10 ?? null}
            unit={data?.units.pm10 ?? 'µg/m³'}
            loading={air.status === 'loading'}
            provider="Open-Meteo Air Quality · CAMS"
            fetchedAt={air.fetchedAt}
            stale={air.stale}
          />
        </div>

        <Card>
          <CardHeader
            title="Latest modeled values"
            subtitle="Model time, not request time"
            icon={<Radio className="size-[15px]" aria-hidden />}
            action={<Badge tone={aqi?.tone ?? 'neutral'}>{aqi ? aqi.label : 'No AQI value'}</Badge>}
          />
          <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
            <Metric label="Model time" value={current?.time ? formatDateTime(new Date(current.time)) : null} hint="Provider timestamp" />
            <Metric label="Age" value={current?.time ? formatRelative(new Date(current.time)) : null} hint="Labelled delayed after 24 h" />
            <Metric label="Ozone" value={current?.ozone ?? null} unit={data?.units.ozone ?? 'µg/m³'} hint="Modeled" />
            <Metric label="Nitrogen dioxide" value={current?.nitrogenDioxide ?? null} unit={data?.units.nitrogenDioxide ?? 'µg/m³'} hint="Modeled" />
          </div>
          <CardFooter>
            <SourceMeta provider="Open-Meteo Air Quality · CAMS" fetchedAt={air.fetchedAt} stale={air.stale} demo={air.demo} note="30 min memory cache · modeled estimate" />
            <span className="text-[10.5px] text-dim">Not a ground-station measurement</span>
          </CardFooter>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <ChartFrame
            title="PM2.5, last 24 hours"
            subtitle="Modeled hourly values"
            state={air.status === 'loading' ? 'loading' : air.status === 'error' ? 'error' : data ? 'ready' : 'empty'}
            provider="Open-Meteo Air Quality · CAMS"
            fetchedAt={air.fetchedAt}
            demo={air.demo}
            height={190}
            onRetry={air.refresh}
          >
            {data ? (
              <SeriesChart
                ariaLabel="Modeled PM2.5 over the last 24 hours"
                series={[{ label: 'PM2.5 (µg/m³)', values: data.series.map((point) => point.pm25 ?? Number.NaN) }]}
                labels={labels}
                unit="µg/m³"
              />
            ) : null}
          </ChartFrame>
          <ChartFrame
            title="PM10, last 24 hours"
            subtitle="Modeled hourly values"
            state={air.status === 'loading' ? 'loading' : air.status === 'error' ? 'error' : data ? 'ready' : 'empty'}
            provider="Open-Meteo Air Quality · CAMS"
            fetchedAt={air.fetchedAt}
            demo={air.demo}
            height={190}
            onRetry={air.refresh}
          >
            {data ? (
              <SeriesChart
                ariaLabel="Modeled PM10 over the last 24 hours"
                series={[{ label: 'PM10 (µg/m³)', values: data.series.map((point) => point.pm10 ?? Number.NaN) }]}
                labels={labels}
                unit="µg/m³"
              />
            ) : null}
          </ChartFrame>
        </div>

        <Card>
          <CardHeader
            title="Ground-station measurements"
            subtitle={stationsEnabled ? `OpenAQ v3 · within ${SEARCH_RADIUS_KM} km of ${selected.label}` : 'OpenAQ v3 · server key required'}
            icon={<Radio className="size-[15px]" aria-hidden />}
            action={
              <Badge tone={stationsEnabled ? 'neutral' : 'warn'}>
                {stationsEnabled ? `${stations.data?.stations.length ?? 0} stations` : 'Not configured'}
              </Badge>
            }
          />
          {!stationsEnabled ? (
            <div className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
              <p>
                Ground-station measurements are separate from the modeled estimate above. They are unavailable until the
                optional server route is configured.
              </p>
              <ol className="list-decimal space-y-1.5 pl-4">
                <li>Create a free account at OpenAQ Explorer and copy an API key.</li>
                <li>Set <code className="rounded bg-surface-2 px-1 py-0.5 text-ink">OPENAQ_API_KEY</code> as a server-side secret on the worker or host. Never put it in a <code className="rounded bg-surface-2 px-1 py-0.5 text-ink">VITE_</code> variable.</li>
                <li>Set the public build variable <code className="rounded bg-surface-2 px-1 py-0.5 text-ink">VITE_AIR_STATIONS_ENDPOINT=/api/air</code> so the browser asks the same-origin worker route.</li>
              </ol>
              <p className="text-dim">The worker route returns nearby stations, haversine distance and the latest PM2.5/PM10 measurements. It returns 503 NOT_CONFIGURED until the key is set.</p>
            </div>
          ) : null}
          {stationsEnabled && stations.status === 'loading' ? <LoadingState label="Loading OpenAQ stations" rows={2} /> : null}
          {stationsEnabled && stations.error ? (
            <ErrorState code={stations.error.code} description={stations.error.message} onRetry={stations.refresh} />
          ) : null}
          {stationsEnabled && stations.status === 'ready' && (stations.data?.stations.length ?? 0) === 0 ? (
            <EmptyState
              icon={<Wind className="size-[18px]" aria-hidden />}
              title="No station within the search radius"
              description="OpenAQ coverage is uneven. A missing station is a coverage gap, not clean air."
            />
          ) : null}
          {stationsEnabled && stations.data && stations.data.stations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-[9.5px] tracking-[0.1em] text-dim uppercase">
                    <th scope="col" className="px-4 py-2 font-medium">Station</th>
                    <th scope="col" className="px-4 py-2 font-medium">Distance</th>
                    <th scope="col" className="px-4 py-2 font-medium">PM2.5</th>
                    <th scope="col" className="px-4 py-2 font-medium">PM10</th>
                    <th scope="col" className="px-4 py-2 font-medium">Measured</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {stations.data.stations.map((station) => (
                    <tr key={station.id}>
                      <td className="px-4 py-2.5 text-[11.5px] text-ink">{station.name}</td>
                      <td className="ap-numeric px-4 py-2.5 text-[11px] text-muted">
                        {station.distanceKm !== null ? `${station.distanceKm.toFixed(1)} km` : DASH}
                      </td>
                      <td className="ap-numeric px-4 py-2.5 text-[11px] text-ink">
                        {station.pm25 !== null ? `${formatNumber(station.pm25, 1)} µg/m³` : DASH}
                      </td>
                      <td className="ap-numeric px-4 py-2.5 text-[11px] text-ink">
                        {station.pm10 !== null ? `${formatNumber(station.pm10, 1)} µg/m³` : DASH}
                      </td>
                      <td className="ap-numeric px-4 py-2.5 text-[11px] text-muted">
                        {station.measuredAt ? formatDateTime(new Date(station.measuredAt)) : DASH}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <CardFooter>
            <SourceMeta provider="OpenAQ v3" fetchedAt={stations.fetchedAt} stale={stations.stale} note="station measurements · server proxy" />
            <span className="text-[10.5px] text-dim">Station readings, not modeled values</span>
          </CardFooter>
        </Card>
      </div>

      <aside className="space-y-4">
        <DataChainCard resolved={selected} live />
        <Card>
          <CardHeader title="How to read this" />
          <ol className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
            {INTERPRETATION.map((item, index) => (
              <li key={item} className="flex gap-2">
                <span className="ap-numeric mt-0.5 text-[10px] text-dim">{String(index + 1).padStart(2, '0')}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </Card>
        <Card>
          <CardHeader title="Data freshness" subtitle="How lag is handled" />
          <div className="space-y-2.5 px-4 pt-3 pb-4 text-[11.5px] leading-relaxed text-muted">
            <p>Open-Meteo updates the CAMS model estimate hourly and rounds to a nearby grid point.</p>
            <p>The panel shows the model timestamp. An old value keeps its age label.</p>
            <p>Estimates are cached for 30 minutes. Station readings are cached for 30 minutes too.</p>
          </div>
          <CardFooter>
            <SourceMeta provider="Open-Meteo Air Quality" fetchedAt={air.fetchedAt} stale={air.stale} demo={air.demo} showIcon={false} note="modeled estimate" />
          </CardFooter>
        </Card>
        <Card>
          <CardHeader title="Coverage" subtitle="Model and monitors" />
          <div className="px-4 pt-3 pb-4 text-[11.5px] leading-relaxed text-muted">
            The CAMS global model gives an estimate for almost any coordinate. Ground monitors are dense in Europe, North
            America and parts of Asia, and sparse elsewhere. A missing station is a coverage gap, not clean air.
          </div>
          <CardFooter>
            <SourceMeta provider="Open-Meteo · OpenAQ" fetchedAt={null} note="model + public monitors" showIcon={false} />
          </CardFooter>
        </Card>
        <Card>
          <CardHeader title="Provider credentials" subtitle="OpenAQ station route" />
          <div className="space-y-2 px-4 pt-3 pb-4 text-[11.5px] leading-relaxed text-muted">
            <p>A free API key from OpenAQ is needed for station measurements. The modeled estimate needs no key.</p>
            <p>The key stays on the server. The browser never sees it.</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge tone={stationsEnabled ? 'ok' : 'warn'}>{stationsEnabled ? 'Endpoint configured' : 'Key required for stations'}</Badge>
              <Link to="/about" className="inline-flex items-center gap-1 text-[11px] text-accent-strong hover:text-accent">
                Provider register
                <ArrowUpRight className="size-3" aria-hidden />
              </Link>
            </div>
          </div>
          <CardFooter>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] text-dim">
              <Info className="size-3" aria-hidden />
              Separate from saving a place
            </span>
          </CardFooter>
        </Card>
      </aside>
    </div>
  );
}

function PollutantCard({
  name,
  note,
  value,
  unit,
  loading,
  provider,
  fetchedAt,
  stale,
}: {
  name: string;
  note: string;
  value: number | null;
  unit: string;
  loading: boolean;
  provider: string;
  fetchedAt: Date | null;
  stale: boolean;
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        size="sm"
        title={name}
        subtitle={`${note} · micrograms per cubic metre`}
        action={<Badge tone="neutral">{unit}</Badge>}
      />
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex items-end gap-2">
          <span className={cn('ap-numeric text-[44px] leading-none', value === null ? 'text-dim' : 'text-ink')}>
            {value === null ? DASH : formatNumber(value, 1)}
          </span>
          <span className="pb-1.5 text-[11px] text-dim">{unit}</span>
        </div>
        <div className="rounded border border-dashed border-line bg-surface-2/40 px-3 py-2 text-[10.5px] leading-relaxed text-dim">
          {loading ? 'Loading modeled estimate…' : 'Modeled estimate from the CAMS global model, not a ground monitor.'}
        </div>
      </div>
      <CardFooter>
        <SourceMeta provider={provider} fetchedAt={fetchedAt} stale={stale} showIcon={false} note="modeled estimate" />
        <span className="text-[10px] text-dim">{loading ? 'Loading' : value === null ? 'No value' : 'CAMS model'}</span>
      </CardFooter>
    </Card>
  );
}

function DataChainCard({ resolved, live = false }: { resolved?: SavedLocation; live?: boolean }) {
  const steps = [
    resolved
      ? {
          title: 'Location saved',
          detail: 'Stored in this browser and shared by every page.',
          tone: 'ok' as const,
          label: 'Ready',
        }
      : {
          title: 'Location saved',
          detail: 'Add a place to begin. No key is needed for this step.',
          tone: 'neutral' as const,
          label: 'No place yet',
        },
    {
      title: 'City to coordinates',
      detail: 'Live suggestions fill coordinates and timezone from Open-Meteo geocoding.',
      tone: 'ok' as const,
      label: 'Available',
    },
    {
      title: 'Modeled air quality',
      detail: 'Open-Meteo Air Quality (CAMS model) needs no key.',
      tone: live ? ('ok' as const) : ('accent' as const),
      label: live ? 'Connected' : 'Live ready',
    },
    {
      title: 'Station measurements',
      detail: 'OpenAQ ground stations need OPENAQ_API_KEY on the server.',
      tone: 'warn' as const,
      label: airStationsEndpoint() ? 'Endpoint set' : 'No key',
    },
  ];

  return (
    <Card>
      <CardHeader
        title="Data chain"
        subtitle={resolved ? resolved.label : 'Separate steps'}
        action={resolved ? undefined : <Badge tone="warn">Start at step 1</Badge>}
      />
      <ul className="divide-y divide-line">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3 px-4 py-3">
            <span className="ap-numeric mt-0.5 text-[10px] text-dim">{String(index + 1).padStart(2, '0')}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium text-ink">{step.title}</div>
              <div className="mt-0.5 text-[10.5px] leading-relaxed text-dim">{step.detail}</div>
            </div>
            <Badge tone={step.tone}>{step.label}</Badge>
          </li>
        ))}
      </ul>
      <CardFooter>
        <span className="text-[10.5px] text-dim">A missing station key never blocks the modeled estimate.</span>
      </CardFooter>
    </Card>
  );
}

function DemoAirView({
  selected,
  air,
  onEdit,
}: {
  selected: SavedLocation;
  air: DemoAirReading;
  onEdit: () => void;
}) {
  const labels = air.series.map((point) => point.time.slice(11, 16));
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Card>
          <CardHeader
            title={selected.label}
            subtitle={selected.placeName ?? coordsLabel(selected.latitude, selected.longitude)}
            icon={<MapPin className="size-[15px]" aria-hidden />}
            action={<Badge tone="accent" dot>Demo data</Badge>}
          />
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {[
              { label: 'Nearest station', value: air.station },
              { label: 'Distance', value: `${air.distanceKm} km` },
              { label: 'Default radius', value: `${SEARCH_RADIUS_KM} km` },
            ].map((cell) => (
              <div key={cell.label} className="bg-surface px-4 py-3.5">
                <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{cell.label}</div>
                <div className="mt-1.5 truncate text-[13px] leading-tight text-ink">{cell.value}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 border-t border-line px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="ap-numeric text-[10.5px] text-dim">{coordsLabel(selected.latitude, selected.longitude)}</span>
            <Button size="sm" variant="ghost" onClick={onEdit}>Edit location</Button>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <DemoPollutantCard name="PM2.5" note="Fine particles" value={air.pm25} />
          <DemoPollutantCard name="PM10" note="Coarse particles" value={air.pm10} />
        </div>

        <Card>
          <CardHeader
            title="Last measurement"
            subtitle="Station reading time (demo dataset)"
            icon={<Radio className="size-[15px]" aria-hidden />}
            action={<Badge tone="accent" dot>Demo data</Badge>}
          />
          <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
            <Metric label="Station" value={air.station} hint="Demo station" />
            <Metric label="Measured" value={formatDateTime(new Date(air.measuredAt))} hint="Source timestamp" />
            <Metric label="Age" value={formatRelative(new Date(air.measuredAt))} hint="Labelled as demo" />
            <Metric label="Pollutants" value="PM2.5, PM10" hint="µg/m³" />
          </div>
          <CardFooter>
            <SourceMeta provider="AtlasPulse demo dataset" fetchedAt={null} demo note="built-in sample readings" />
            <span className="text-[10.5px] text-dim">Sample values · not live measurements</span>
          </CardFooter>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <ChartFrame
            title="PM2.5, last 24 hours"
            subtitle="Hourly readings · demo dataset"
            state="ready"
            provider="AtlasPulse demo dataset"
            demo
            height={190}
          >
            <SeriesChart
              ariaLabel="Demo PM2.5 readings over the last 24 hours"
              series={[{ label: 'PM2.5 (µg/m³)', values: air.series.map((point) => point.pm25) }]}
              labels={labels}
              unit="µg/m³"
            />
          </ChartFrame>
          <ChartFrame
            title="PM10, last 24 hours"
            subtitle="Hourly readings · demo dataset"
            state="ready"
            provider="AtlasPulse demo dataset"
            demo
            height={190}
          >
            <SeriesChart
              ariaLabel="Demo PM10 readings over the last 24 hours"
              series={[{ label: 'PM10 (µg/m³)', values: air.series.map((point) => point.pm10) }]}
              labels={labels}
              unit="µg/m³"
            />
          </ChartFrame>
        </div>
      </div>

      <aside className="space-y-4">
        <DataChainCard resolved={selected} />
        <Card>
          <CardHeader title="Demo data notice" icon={<Info className="size-[15px]" aria-hidden />} />
          <div className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
            <p>These readings come from the built-in AtlasPulse demo dataset. They are sample values, not live Open-Meteo or OpenAQ measurements.</p>
            <p>Turn off Demo mode in Settings to load the live modeled estimate and the OpenAQ station setup state.</p>
          </div>
        </Card>
      </aside>
    </div>
  );
}

function DemoPollutantCard({ name, note, value }: { name: string; note: string; value: number }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        size="sm"
        title={name}
        subtitle={`${note} · micrograms per cubic metre`}
        action={<Badge tone="accent">µg/m³</Badge>}
      />
      <div className="flex flex-1 items-end gap-2 p-4">
        <span className="ap-numeric text-[40px] leading-none text-ink">{value}</span>
        <span className="pb-1.5 text-[11px] text-dim">µg/m³</span>
      </div>
      <CardFooter>
        <SourceMeta provider="AtlasPulse demo dataset" fetchedAt={null} demo showIcon={false} />
        <span className="text-[10px] text-dim">Demo value</span>
      </CardFooter>
    </Card>
  );
}

// Unused import lint guard: AirQualityData is referenced for type documentation.
export type { AirQualityData };
