import { useCallback, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Field, Input, Select } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { SourceMeta } from '@/components/ui/Provenance';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { BarChart } from '@/components/ui/BarChart';
import { getEarthquakes, type EarthquakeEvent } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { formatDistance, usePreferences } from '@/features/preferences/usePreferences';
import { formatDateTime } from '@/lib/format';

function earthquakeColumns(distanceUnit: 'km' | 'mi'): readonly Column<EarthquakeEvent>[] {
  return [
  {
    key: 'time',
    header: 'Event time',
    render: (row) => (
      <span className="block">
        <time dateTime={new Date(row.time).toISOString()}>{formatDateTime(row.time, 'UTC')} UTC</time>
        <span className="block text-[10px] text-dim">{formatDateTime(row.time)} local</span>
      </span>
    ),
    width: '170px',
  },
  {
    key: 'mag',
    header: 'Mag',
    render: (row) => row.magnitude.toFixed(1),
    align: 'right',
    mono: true,
    width: '64px',
  },
  { key: 'place', header: 'Place', render: (row) => <a href={row.url} target="_blank" rel="noreferrer" className="text-accent-strong hover:text-accent">{row.place}</a> },
  { key: 'depth', header: 'Depth', render: (row) => formatDistance(row.depthKm, distanceUnit), align: 'right', mono: true, width: '90px' },
  ];
}

export function Earthquakes() {
  const { preferences } = usePreferences();
  const [window, setWindow] = useState('24h');
  const [minMagnitude, setMinMagnitude] = useState('2.5');
  const [place, setPlace] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const loadEvents = useCallback((signal: AbortSignal) => getEarthquakes(window, Number(minMagnitude), signal), [window, minMagnitude]);
  const quakes = useProviderData(`usgs:${window}:${minMagnitude}`, loadEvents);
  const filteredEvents = useMemo(() => {
    const rows = (quakes.data ?? []).filter((event) => event.place.toLowerCase().includes(place.trim().toLowerCase()));
    return rows.sort((left, right) => sortBy === 'strongest' ? right.magnitude - left.magnitude : right.time - left.time);
  }, [quakes.data, place, sortBy]);
  const depths = filteredEvents.map((event) => event.depthKm).sort((left, right) => left - right);
  const medianDepth = depths.length ? depths[Math.floor(depths.length / 2)] ?? null : null;
  const stats = [
    { label: 'Events in window', value: quakes.status !== 'ready' ? '—' : String(filteredEvents.length), hint: 'USGS catalogue' },
    { label: 'Strongest magnitude', value: quakes.status !== 'ready' || !filteredEvents.length ? '—' : Math.max(...filteredEvents.map((event) => event.magnitude)).toFixed(1), hint: 'Filtered events' },
    { label: 'Median depth', value: quakes.status !== 'ready' || medianDepth === null ? '—' : formatDistance(medianDepth, preferences.distanceUnit), hint: medianDepth === null ? 'No events' : `Filtered events · ${preferences.distanceUnit}` },
    { label: 'Tsunami flags', value: quakes.status !== 'ready' ? '—' : String(filteredEvents.filter((event) => event.tsunami).length), hint: 'USGS tsunami flag' },
  ];
  const magnitudeBuckets = [
    { label: '<2', count: filteredEvents.filter((event) => event.magnitude < 2).length },
    { label: '2–3.9', count: filteredEvents.filter((event) => event.magnitude >= 2 && event.magnitude < 4).length },
    { label: '4–4.9', count: filteredEvents.filter((event) => event.magnitude >= 4 && event.magnitude < 5).length },
    { label: '5–5.9', count: filteredEvents.filter((event) => event.magnitude >= 5 && event.magnitude < 6).length },
    { label: '6+', count: filteredEvents.filter((event) => event.magnitude >= 6).length },
  ];
  const panelState = quakes.status === 'loading' ? 'loading' : quakes.error ? 'error' : filteredEvents.length ? 'ready' : 'empty';

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Activity className="size-3.5" aria-hidden />
            Explore · Earthquakes
          </>
        }
        title="Earthquake monitor"
        description="Recent seismic events from the USGS catalogue, with magnitude, place, depth and event time. Times are shown in UTC and in your local time zone."
        actions={
          <Link to="/map" className={buttonClasses('secondary', 'md')}>
            Open on map
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        }
        meta={
          <>
            <Badge tone="neutral">USGS FDSN event API</Badge>
            <Badge tone={quakes.status === 'ready' ? (quakes.demo ? 'accent' : quakes.stale ? 'warn' : 'ok') : quakes.error ? 'danger' : 'warn'} dot>
              {quakes.status === 'ready' ? (quakes.demo ? 'Demo data' : quakes.stale ? 'Stale data' : 'Connected') : quakes.error ? 'Source error' : 'Loading'}
            </Badge>
            {quakes.demo ? <Badge tone="accent" dot>Demo dataset</Badge> : null}
            <span className="text-[10.5px] text-dim">No key required · 5 min memory cache</span>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-surface px-4 py-3.5">
            <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{stat.label}</div>
            <div className={`ap-numeric mt-2 text-[22px] leading-none ${stat.value === '—' ? 'text-dim' : 'text-ink'}`}>{stat.value}</div>
            <div className="mt-2 text-[10px] text-dim">{stat.hint}</div>
          </div>
        ))}
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-3.5 lg:flex-row lg:items-end">
          <div className="flex items-center gap-2 text-[10.5px] tracking-[0.08em] text-dim uppercase lg:pb-2">
            <SlidersHorizontal className="size-3.5" aria-hidden />
            Filters
          </div>
          <Field label="Window" htmlFor="quake-window" className="w-[150px]">
            <Select id="quake-window" value={window} onChange={(event) => setWindow(event.target.value)}>
              <option value="1h">Last hour</option>
              <option value="24h">Last 24 h</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </Select>
          </Field>
          <Field label="Minimum magnitude" htmlFor="quake-mag" className="w-[170px]">
            <Select id="quake-mag" value={minMagnitude} onChange={(event) => setMinMagnitude(event.target.value)}>
              <option value="0">All events</option>
              <option value="2.5">2.5 and above</option>
              <option value="4.5">4.5 and above</option>
              <option value="6">6.0 and above</option>
            </Select>
          </Field>
          <Field label="Place contains" htmlFor="quake-place" className="min-w-[200px] flex-1">
            <Input
              id="quake-place"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              placeholder="e.g. Chile, Japan, Pacific"
            />
          </Field>
          <Field label="Sort by" htmlFor="quake-sort" className="w-[150px]">
            <Select id="quake-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="strongest">Strongest first</option>
            </Select>
          </Field>
          <Button
            variant="secondary"
            icon={<RotateCcw className="size-3.5" aria-hidden />}
            onClick={() => {
              setWindow('24h');
              setMinMagnitude('2.5');
              setPlace('');
              setSortBy('newest');
            }}
            disabled={window === '24h' && minMagnitude === '2.5' && place.trim().length === 0 && sortBy === 'newest'}
          >
            Reset
          </Button>
        </div>
        <p className="border-t border-line px-3.5 py-2 text-[10.5px] text-dim">
          Window and magnitude are sent to USGS; place and sort are applied to the returned events.
        </p>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Event list"
            subtitle={`Magnitude ${minMagnitude === '0' ? 'all' : `${minMagnitude}+`} · ${window}${
              place.trim() ? ` · place “${place.trim()}”` : ''
            } · ${sortBy === 'newest' ? 'newest first' : 'strongest first'}`}
            action={<Badge tone="neutral">{filteredEvents.length} events</Badge>}
          />
          <DataTable
            columns={earthquakeColumns(preferences.distanceUnit)}
            rows={filteredEvents.slice(0, 100)}
            rowKey={(row) => row.id}
            caption="Recent earthquakes"
            empty={
              quakes.status === 'loading' ? <LoadingState label="Loading USGS events" rows={4} /> :
              quakes.error ? <ErrorState code={quakes.error.code} description={quakes.error.message} onRetry={quakes.refresh} /> :
              <EmptyState title={place.trim() ? 'No events match this place' : 'No events in this range'} description={place.trim() ? 'Try a broader place name or clear the place filter.' : 'USGS returned no events for this magnitude and time window.'} />
            }
          />
          <div className="border-t border-line px-4 py-2.5 text-[10.5px] text-dim">
            {filteredEvents.length > 100 ? `Showing the first 100 of ${filteredEvents.length} matching events. ` : ''}
            Every event links to its USGS record. No event is added unless USGS published it.
          </div>
          <div className="border-t border-line px-4 py-2.5"><SourceMeta provider="USGS FDSN event API" fetchedAt={quakes.fetchedAt} stale={quakes.stale} demo={quakes.demo} note={quakes.demo ? 'built-in demo dataset' : '5 min memory cache'} /></div>
        </Card>

        <div className="space-y-4">
          <ChartFrame
            title="Magnitude distribution"
            subtitle="Events per magnitude band in the window"
            state={panelState}
            provider="USGS"
            fetchedAt={quakes.fetchedAt}
            demo={quakes.demo}
            height={190}
            onRetry={quakes.refresh}
          >
            {filteredEvents.length ? <BarChart ariaLabel="Earthquake count by magnitude band" labels={magnitudeBuckets.map((bucket) => bucket.label)} values={magnitudeBuckets.map((bucket) => bucket.count)} /> : null}
          </ChartFrame>
          <Card>
            <CardHeader title="Map view" subtitle="Events as map markers" />
            <div className="p-4">
              <p className="text-[11.5px] leading-relaxed text-muted">{filteredEvents.length} current events match the filters. Open the map to view saved places and earthquake markers.</p>
              <Link to="/map?layer=earthquakes" className={buttonClasses('secondary', 'sm', 'mt-3')}>Open event map</Link>
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
