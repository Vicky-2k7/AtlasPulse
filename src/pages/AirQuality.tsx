import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Info, MapPin, Plus, Radio, Wind } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { Metric, SourceMeta } from '@/components/ui/Provenance';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState } from '@/components/ui/States';
import { SeriesChart } from '@/components/ui/SeriesChart';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { LocationToolbar } from '@/features/locations/LocationToolbar';
import { hasCoordinates, useSavedLocations, type SavedLocation } from '@/features/saved/useSavedLocations';
import { usePreferences } from '@/features/preferences/usePreferences';
import { demoAirQuality, type DemoAirReading } from '@/features/demo/demoData';
import { coordsLabel, DASH, formatDateTime, formatRelative } from '@/lib/format';

const SEARCH_RADIUS_KM = 25;

const INTERPRETATION = [
  'Values are raw station measurements, in micrograms per cubic metre.',
  'AtlasPulse does not convert them to an index without naming the formula.',
  'A reading older than 24 hours is shown as delayed, not as current.',
  'If no station is close enough, the panel says so. It never estimates.',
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
        description="PM2.5 and PM10 readings from ground stations, with the station name and the time of the last measurement. Coverage is uneven, so missing data is normal and labelled."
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
            <Badge tone="neutral">OpenAQ v3</Badge>
            <Badge tone={preferences.demoMode ? 'accent' : 'warn'} dot>
              {preferences.demoMode ? 'Demo dataset' : 'Provider key not configured'}
            </Badge>
            {selected ? (
              <Badge tone="accent" dot>
                {selected.label}
              </Badge>
            ) : (
              <Badge tone="neutral">No location selected</Badge>
            )}
            <span className="text-[10.5px] text-dim">Free tier: 60 requests a minute · no key in the browser</span>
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
              description="Air quality is measured around a place. Save a place with coordinates and this explorer becomes ready for station data. No API key is needed to save a place."
              action={
                <Button variant="primary" icon={<Plus className="size-3.5" aria-hidden />} onClick={openAdd}>
                  Add your first location
                </Button>
              }
            />
            <div className="grid gap-px border-t border-line bg-line sm:grid-cols-3">
              {[
                ['1. Save a place', 'Name plus optional coordinates. Works now.'],
                ['2. Resolve a city', 'Search Open-Meteo geocoding from the location dialog.'],
                ['3. Read stations', 'Needs the OpenAQ key on the server.'],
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
              description={`“${selected.label}” is saved, but station lookup needs a latitude and longitude. Edit the place and search its city name, or enter coordinates directly.`}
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
        <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <Card>
              <CardHeader
                title={selected.label}
                subtitle={selected.placeName ?? coordsLabel(selected.latitude, selected.longitude)}
                icon={<MapPin className="size-[15px]" aria-hidden />}
                action={
                  <Badge tone="warn" dot>
                    Station not connected
                  </Badge>
                }
              />
              <div className="grid gap-px bg-line sm:grid-cols-3">
                {[
                  { label: 'Default radius', value: `${SEARCH_RADIUS_KM} km` },
                  { label: 'Nearest station', value: DASH },
                  { label: 'Distance', value: DASH },
                ].map((cell) => (
                  <div key={cell.label} className="bg-surface px-4 py-3.5">
                    <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{cell.label}</div>
                    <div className="ap-numeric mt-1.5 text-[17px] leading-none text-ink">{cell.value}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-2 border-t border-line px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="ap-numeric text-[10.5px] text-dim">
                  {coordsLabel(selected.latitude, selected.longitude)}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(selected)}>
                    Edit location
                  </Button>
                  <Link to="/map" className={buttonClasses('secondary', 'sm')}>
                    Open map
                    <ArrowUpRight className="size-3" aria-hidden />
                  </Link>
                </div>
              </div>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              <PollutantCard name="PM2.5" note="Fine particles" />
              <PollutantCard name="PM10" note="Coarse particles" />
            </div>

            <Card>
              <CardHeader
                title="Last measurement"
                subtitle="Station reading time, not request time"
                icon={<Radio className="size-[15px]" aria-hidden />}
                action={<Badge tone="neutral">No reading</Badge>}
              />
              <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
                <Metric label="Station" value={null} hint="Awaiting station list" />
                <Metric label="Measured" value={null} hint="Source timestamp" />
                <Metric label="Age" value={null} hint="Shown as delayed after 24 h" />
                <Metric label="Pollutants" value={null} hint="PM2.5, PM10" />
              </div>
              <CardFooter>
                <SourceMeta provider="OpenAQ" fetchedAt={null} note="30 min cache" />
                <span className="text-[10.5px] text-dim">Values appear only after a successful fetch</span>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader
                title="Nearby stations"
                subtitle={`Within ${SEARCH_RADIUS_KM} km of ${selected.label}`}
                action={<Badge tone="neutral">0 found</Badge>}
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line text-[9.5px] tracking-[0.1em] text-dim uppercase">
                      <th scope="col" className="px-4 py-2 font-medium">
                        Station
                      </th>
                      <th scope="col" className="px-4 py-2 font-medium">
                        Distance
                      </th>
                      <th scope="col" className="px-4 py-2 font-medium">
                        PM2.5
                      </th>
                      <th scope="col" className="px-4 py-2 font-medium">
                        PM10
                      </th>
                      <th scope="col" className="px-4 py-2 font-medium">
                        Measured
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5}>
                        <EmptyState
                          icon={<Wind className="size-[18px]" aria-hidden />}
                          title="No station list yet"
                          description="The station lookup runs on the server with the OpenAQ key. When it returns, stations appear here with their distance and last reading."
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <ChartFrame
                title="PM2.5, last 24 hours"
                subtitle="Hourly station readings"
                state="not_configured"
                provider="OpenAQ"
                height={190}
              />
              <ChartFrame
                title="PM10, last 24 hours"
                subtitle="Hourly station readings"
                state="not_configured"
                provider="OpenAQ"
                height={190}
              />
            </div>
          </div>

          <aside className="space-y-4">
            <DataChainCard resolved={selected} />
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
                <p>OpenAQ stations report at different intervals, often once an hour.</p>
                <p>The panel shows the station timestamp. A stale reading keeps its age badge.</p>
                <p>Results are cached for 30 minutes to respect the free tier.</p>
              </div>
              <CardFooter>
                <SourceMeta provider="OpenAQ" fetchedAt={null} showIcon={false} note="no reading yet" />
              </CardFooter>
            </Card>
            <Card>
              <CardHeader title="Coverage" subtitle="Where stations exist" />
              <div className="px-4 pt-3 pb-4 text-[11.5px] leading-relaxed text-muted">
                Ground coverage is dense in Europe, North America and parts of Asia, and sparse elsewhere. A missing
                station is a coverage gap, not clean air.
              </div>
              <CardFooter>
                <SourceMeta provider="OpenAQ" fetchedAt={null} note="public monitors" showIcon={false} />
              </CardFooter>
            </Card>
            <Card>
              <CardHeader title="Provider" subtitle="OpenAQ v3" />
              <div className="space-y-2 px-4 pt-3 pb-4 text-[11.5px] leading-relaxed text-muted">
                <p>A free key from OpenAQ is needed for measurements and stations.</p>
                <p>The key stays on the server. The browser never sees it.</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Badge tone="warn">Key required</Badge>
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

function PollutantCard({ name, note }: { name: string; note: string }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        size="sm"
        title={name}
        subtitle={`${note} · micrograms per cubic metre`}
        action={<Badge tone="neutral">µg/m³</Badge>}
      />
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex items-end gap-2">
          <span className="ap-numeric text-[44px] leading-none text-dim">{DASH}</span>
          <span className="pb-1.5 text-[11px] text-dim">µg/m³</span>
        </div>
        <div className="rounded border border-dashed border-line bg-surface-2/40 px-3 py-2 text-[10.5px] leading-relaxed text-dim">
          A 24-hour series appears here when OpenAQ returns a station reading.
        </div>
      </div>
      <CardFooter>
        <SourceMeta provider="OpenAQ" fetchedAt={null} showIcon={false} />
        <span className="text-[10px] text-dim">No readings · key required</span>
      </CardFooter>
    </Card>
  );
}

function DataChainCard({ resolved }: { resolved?: SavedLocation }) {
  const steps = [
    resolved
      ? {
          title: 'Location saved',
          detail: 'Stored in this browser.',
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
      detail: 'Search a city in the location dialog to fill coordinates.',
      tone: 'ok' as const,
      label: 'Available',
    },
    {
      title: 'Station readings',
      detail: 'Needs the OpenAQ key on the server.',
      tone: 'warn' as const,
      label: 'No key',
    },
  ];

  return (
    <Card>
      <CardHeader
        title="Data chain"
        subtitle={resolved ? resolved.label : 'Three separate steps'}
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
        <span className="text-[10.5px] text-dim">A missing key never blocks a saved place.</span>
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
            <p>These readings come from the built-in AtlasPulse demo dataset. They are sample values, not live OpenAQ measurements.</p>
            <p>Turn off Demo mode in Settings to return to the live OpenAQ setup state, which needs a server-side key.</p>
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
