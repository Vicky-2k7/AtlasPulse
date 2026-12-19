import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CloudSun,
  Globe2,
  MapPin,
  Newspaper,
  Plus,
  Rocket,
  Settings2,
  Star,
  Wind,
  X,
} from 'lucide-react';
import { OrbitGlobe } from '@/components/globe/OrbitGlobe';
import { ApodThumbnail } from '@/components/space/ApodMedia';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { Metric, SourceMeta } from '@/components/ui/Provenance';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, ErrorState, LoadingState, NotConnectedState, Skeleton } from '@/components/ui/States';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { useClock } from '@/hooks/useClock';
import { coordsLabel, formatDateTime, formatNumber } from '@/lib/format';
import { weatherCodeLabel } from '@/lib/weather';
import { hasCoordinates, useSavedLocations } from '@/features/saved/useSavedLocations';
import { useDashboardData } from '@/features/dashboard/useDashboardData';
import { usePreferences } from '@/features/preferences/usePreferences';
import { DEMO_COUNTRIES, demoAirQuality } from '@/features/demo/demoData';
import { cn } from '@/lib/cn';

function toneForStatus(status: 'idle' | 'loading' | 'ready' | 'error', stale = false, demo = false) {
  if (status === 'error') return 'danger' as const;
  if (status === 'ready' && demo) return 'accent' as const;
  if (status === 'ready' && !stale) return 'ok' as const;
  return 'warn' as const;
}

function statusLabel(status: 'idle' | 'loading' | 'ready' | 'error', stale = false, demo = false) {
  if (status === 'error') return 'Unavailable';
  if (status === 'loading') return 'Loading';
  if (status === 'ready') return demo ? 'Demo data' : stale ? 'Stale data' : 'Connected';
  return 'Setup required';
}

function PanelLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10.5px] text-dim transition-colors hover:text-accent-strong"
    >
      {label}
      <ArrowUpRight className="size-3" aria-hidden />
    </Link>
  );
}

export function Dashboard() {
  const now = useClock();
  const { preferences } = usePreferences();
  const { locations, selectedId, defaultId, add, remove, select } = useSavedLocations();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedQuakeId, setSelectedQuakeId] = useState<string | null>(null);

  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const timeLabel = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(now);
  const defaultPlace = locations.find((place) => place.id === defaultId) ?? null;
  const activePlace = locations.find((place) => place.id === selectedId) ?? defaultPlace;
  const activeCoordinates = activePlace && hasCoordinates(activePlace)
    ? { latitude: activePlace.latitude, longitude: activePlace.longitude }
    : null;
  const data = useDashboardData(activeCoordinates);
  const resources = [data.weather, data.air, data.countries, data.quakes, data.currency, data.news, data.space];
  const connectedCount = resources.filter((resource) => resource.status === 'ready').length;
  const demoActive = resources.some((resource) => resource.demo);
  const demoAir = preferences.demoMode && activePlace && hasCoordinates(activePlace)
    ? demoAirQuality(activePlace.latitude, activePlace.longitude)
    : null;
  const demoCountry = DEMO_COUNTRIES[0] ?? null;
  const liveAir = data.air.data;
  const activeCountry = data.countries.data?.find((country) => country.cca2 === activePlace?.countryCode) ?? null;

  const events = data.quakes.data ?? [];
  const articles = data.news.data ?? [];
  const selectedEvent = events.find((event) => event.id === selectedQuakeId) ?? null;
  const current = data.weather.data?.current;
  const units = data.weather.data?.current_units;
  const quote = data.currency.data;
  const picture = data.space.data;

  const telemetry = [
    {
      label: 'Weather',
      value: current ? `${formatNumber(current.temperature_2m, 1)} ${units?.temperature_2m ?? '°C'}` : '—',
      hint: data.weather.status === 'error' ? 'Open-Meteo unavailable' : 'Open-Meteo · current conditions',
      sub: activePlace ? `For ${activePlace.label}` : 'Add a place with coordinates',
    },
    {
      label: 'Earthquakes · 24 h',
      value: data.quakes.data ? String(events.length) : '—',
      hint: 'USGS · magnitude 4.5+',
      sub: 'Events in the last 24 hours',
    },
    {
      label: 'Reference rate',
      value: quote ? `1 EUR = ${formatNumber(quote.rate, 4)} USD` : '—',
      hint: quote ? `Frankfurter · ${quote.date}` : 'Frankfurter reference rates',
      sub: 'Daily, not tick data',
    },
    {
      label: 'Air quality',
      value: demoAir
        ? formatNumber(demoAir.pm25, 1)
        : liveAir?.current.pm25 !== null && liveAir?.current.pm25 !== undefined
          ? formatNumber(liveAir.current.pm25, 1)
          : '—',
      hint: demoAir
        ? 'Demo dataset · PM2.5 µg/m³'
        : liveAir
          ? 'Modeled estimate · CAMS via Open-Meteo'
          : data.air.status === 'error'
            ? 'Open-Meteo Air Quality unavailable'
            : 'Open-Meteo Air Quality · PM2.5 µg/m³',
      sub: activePlace ? `Air quality for ${activePlace.label}` : 'Add a place with coordinates',
    },
  ];

  const providerRows = [
    { name: 'Open-Meteo Weather', status: data.weather.status, stale: data.weather.stale, demo: data.weather.demo, detail: activeCoordinates ? 'Weather and geocoding' : 'Add a saved location with coordinates' },
    { name: 'Open-Meteo Air Quality', status: data.air.status, stale: data.air.stale, demo: data.air.demo, detail: activeCoordinates ? 'Modeled CAMS estimate' : 'Add a saved location with coordinates' },
    { name: 'GDELT Context', status: data.news.status, stale: data.news.stale, demo: data.news.demo, detail: 'News discovery' },
    { name: 'USGS', status: data.quakes.status, stale: data.quakes.stale, demo: data.quakes.demo, detail: 'Earthquake catalogue' },
    { name: 'Frankfurter', status: data.currency.status, stale: data.currency.stale, demo: data.currency.demo, detail: 'Daily reference rates' },
    { name: 'NASA APOD', status: data.space.status, stale: data.space.stale, demo: data.space.demo, detail: 'Astronomy picture feed' },
    { name: 'REST Countries data', status: data.countries.status, stale: data.countries.stale, demo: data.countries.demo, detail: data.countries.demo ? 'Demo country profiles' : 'Public dataset via jsDelivr' },
    { name: 'AtlasPulse Intelligence', status: 'ready' as const, stale: false, demo: preferences.demoMode, detail: preferences.demoMode ? 'Demo assistant available' : 'Assistant ready' },
  ];
  const readyProviders = providerRows.filter((provider) => provider.status === 'ready').length;

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <CalendarClock className="size-3.5" aria-hidden />
            Global intelligence · Command centre
          </>
        }
        title="World at a glance"
        description="One surface for weather, news, seismic activity, reference rates, air quality and space. Every panel states its provider and its freshness."
        actions={
          <>
            <Link to="/my-dashboard" className={buttonClasses('secondary', 'md')}>
              <Settings2 className="size-3.5" aria-hidden />
              Personalise
            </Link>
            <Link to="/map" className={buttonClasses('primary', 'md')}>
              Open map
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </>
        }
        meta={
          <>
            <Badge tone="neutral">{dateLabel}</Badge>
            <span className="ap-numeric text-[11.5px] text-muted">{timeLabel}</span>
            <span className="hidden text-line-strong sm:inline" aria-hidden>
              ·
            </span>
            <Badge tone={demoActive || preferences.demoMode ? 'accent' : readyProviders > 0 ? 'ok' : 'warn'} dot>
              {demoActive || preferences.demoMode ? 'Demo dataset active' : `${readyProviders} of 8 sources available`}
            </Badge>
            <span className="text-[10.5px] text-dim">Local time from this device</span>
          </>
        }
      />

      {/* Telemetry strip */}
      <div className="ap-glass grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line lg:grid-cols-4">
        {telemetry.map((slot) => (
          <div key={slot.label} className="relative bg-surface-2/25 px-4 py-3.5">
            <div className="flex items-center gap-2">
              <span className="size-1 rounded-full bg-accent/80" aria-hidden />
              <span className="ap-telemetry-label">{slot.label}</span>
            </div>
            <div className={cn('ap-numeric mt-2 text-[18px] leading-tight', slot.value === '—' ? 'text-dim' : 'text-ink')}>
              {slot.value}
            </div>
            <div className="mt-2 truncate text-[10px] text-dim">{slot.hint}</div>
            <div className="truncate text-[10px] text-dim/70">{slot.sub}</div>
          </div>
        ))}
      </div>

      {/* Command layout: left panels · Earth · right panels */}
      <div className="grid items-start gap-4 xl:grid-cols-[300px_minmax(0,1fr)_320px] 2xl:grid-cols-[318px_minmax(0,1fr)_338px]">
        {/* Left column */}
        <div className="order-2 grid gap-4 md:grid-cols-2 xl:order-1 xl:grid-cols-1">
          {/* Global news */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader
              title="Global news"
              subtitle="GDELT · live coverage"
              icon={<Newspaper className="size-[15px]" aria-hidden />}
              action={<PanelLink to="/news" label="Open" />}
            />
            <div className="min-h-[80px] flex-1">
              {data.news.status === 'loading' ? (
                <div className="space-y-2.5 p-4">
                  {[0, 1, 2].map((row) => (
                    <Skeleton key={row} className="h-3 w-full" />
                  ))}
                </div>
              ) : null}
              {data.news.error ? (
                <ErrorState description="GDELT did not answer. No substitute headlines are shown." onRetry={data.news.refresh} className="py-6" />
              ) : null}
              {data.news.status === 'ready' && articles.length === 0 ? (
                <EmptyState title="No headlines returned" description="GDELT returned no articles for this query." className="py-6" />
              ) : null}
              {articles.length > 0 ? (
                <ul className="divide-y divide-line/70">
                  {articles.slice(0, 4).map((article) => (
                    <li key={article.url} className="px-4 py-2.5">
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-[11.5px] leading-snug text-ink transition-colors hover:text-accent-strong"
                      >
                        {article.title}
                      </a>
                      <span className="mt-1 block text-[10px] text-dim">
                        {article.domain} · {article.country || article.language || 'GDELT'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <CardFooter className="py-2">
              <SourceMeta provider="GDELT" fetchedAt={data.news.fetchedAt} stale={data.news.stale} demo={data.news.demo} showIcon={false} />
            </CardFooter>
          </Card>

          {/* Recent earthquakes */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader
              title="Recent earthquakes"
              subtitle="USGS · magnitude 4.5+ · 24 h"
              icon={<Activity className="size-[15px]" aria-hidden />}
              action={<PanelLink to="/earthquakes" label="Open" />}
            />
            <div className="min-h-[80px] flex-1">
              {data.quakes.status === 'loading' ? <LoadingState label="Loading USGS events" rows={3} /> : null}
              {data.quakes.error ? (
                <ErrorState description="USGS did not answer. No substitute events are shown." onRetry={data.quakes.refresh} className="py-6" />
              ) : null}
              {data.quakes.status === 'ready' && events.length === 0 ? (
                <EmptyState title="No events in this window" description="USGS returned no magnitude 4.5+ events in the last 24 hours." className="py-6" />
              ) : null}
              {events.length > 0 ? (
                <ul className="divide-y divide-line/70">
                  {events.slice(0, 5).map((event) => {
                    const active = event.id === selectedQuakeId;
                    return (
                      <li key={event.id} className={cn('relative', active && 'bg-warn/10')}>
                        <span
                          className={cn('absolute inset-y-0 left-0 w-[2px]', active ? 'bg-warn' : 'bg-transparent')}
                          aria-hidden
                        />
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedQuakeId(active ? null : event.id)}
                          className="flex w-full items-start gap-2 px-4 py-2.5 text-left transition-colors hover:bg-surface-2/50"
                        >
                          <Badge tone="warn" className="ap-numeric">M {event.magnitude.toFixed(1)}</Badge>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11.5px] text-ink">{event.place}</span>
                            <time className="block text-[10px] text-dim">{formatDateTime(event.time, 'UTC')} UTC</time>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
            <CardFooter className="py-2">
              <span className="text-[10px] text-dim">Select an event to centre it on the globe</span>
              <a
                href="https://earthquake.usgs.gov/"
                target="_blank"
                rel="noreferrer"
                className="text-[10.5px] text-accent-strong hover:text-accent"
              >
                USGS
              </a>
            </CardFooter>
          </Card>

          {/* Space discovery */}
          <Card className="flex flex-col overflow-hidden md:col-span-2 xl:col-span-1">
            <CardHeader
              title="Space discoveries"
              subtitle="NASA · astronomy picture"
              icon={<Rocket className="size-[15px]" aria-hidden />}
              action={<PanelLink to="/space" label="Open" />}
            />
            <div className="min-h-[80px] flex-1">
              {data.space.status === 'loading' ? <LoadingState label="Loading NASA entry" rows={2} /> : null}
              {data.space.error ? (
                <ErrorState description="NASA APOD did not answer. No substitute entry is shown." onRetry={data.space.refresh} className="py-6" />
              ) : null}
              {picture ? (
                <div>
                  <ApodThumbnail record={picture} />
                  <div className="px-4 py-3">
                    <p className="text-[12px] leading-snug font-medium text-ink">{picture.title}</p>
                    <p className="mt-1 text-[10px] text-dim">
                      {picture.date}
                      {picture.credit ? ` · ${picture.credit}` : ''}
                    </p>
                    <a
                      href={picture.permalink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[10.5px] text-accent-strong hover:text-accent"
                    >
                      Open NASA entry
                      <ArrowUpRight className="size-3" aria-hidden />
                    </a>
                  </div>
                </div>
              ) : null}
            </div>
          </Card>
        </div>

        {/* Centre: Earth observation stage */}
        <section
          aria-label="Earth observation"
          className="ap-glass ap-rise relative order-1 flex flex-col overflow-hidden rounded-lg border border-line shadow-panel xl:order-2"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(58% 52% at 50% 46%, rgb(28 110 190 / 0.24), transparent 72%)',
            }}
            aria-hidden
          />
          <div className="relative flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inline-flex size-2 animate-ping rounded-full bg-accent/50" />
                <span className="relative inline-flex size-2 rounded-full bg-accent" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-[12.5px] font-medium text-ink">Earth observation</h2>
                <p className="truncate text-[10px] tracking-[0.08em] text-dim uppercase">Orbital view · live feeds</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Badge tone="warn" dot>{events.length} seismic</Badge>
              <Badge tone="accent" dot>{locations.filter((place) => hasCoordinates(place)).length} places</Badge>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-2 py-2 sm:px-4">
            <div className="aspect-square w-full max-w-[560px]">
              <OrbitGlobe
                places={locations}
                events={events}
                selectedEventId={selectedQuakeId}
                onSelectEvent={(event) => setSelectedQuakeId(event ? event.id : null)}
                selectedPlaceId={activePlace?.id ?? null}
                onSelectPlace={(place) => select(place.id)}
              />
            </div>
          </div>

          {/* Signal readout */}
          <div className="relative border-t border-line px-4 py-3">
            {selectedEvent ? (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="ap-telemetry-label flex items-center gap-2">
                    <span className="size-1 rounded-full bg-warn" aria-hidden />
                    Seismic signal
                  </div>
                  <p className="mt-1 truncate text-[12.5px] font-medium text-ink">{selectedEvent.place}</p>
                  <p className="ap-numeric mt-0.5 text-[10.5px] text-dim">
                    M {selectedEvent.magnitude.toFixed(1)} · {selectedEvent.depthKm.toFixed(1)} km deep ·{' '}
                    {formatDateTime(selectedEvent.time, 'UTC')} UTC
                    {selectedEvent.tsunami ? ' · tsunami flag' : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <a
                    href={selectedEvent.url}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClasses('secondary', 'sm')}
                  >
                    USGS record
                    <ArrowUpRight className="size-3" aria-hidden />
                  </a>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Clear selected event"
                    onClick={() => setSelectedQuakeId(null)}
                  >
                    <X className="size-3.5" aria-hidden />
                  </Button>
                </div>
              </div>
            ) : activePlace ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="ap-telemetry-label">Active station</div>
                  <p className="mt-1 truncate text-[12px] text-ink">
                    {activePlace.label}
                    {activeCoordinates ? (
                      <span className="ap-numeric ml-2 text-[10.5px] text-dim">
                        {coordsLabel(activeCoordinates.latitude, activeCoordinates.longitude)}
                      </span>
                    ) : (
                      <span className="ml-2 text-[10.5px] text-warn">Coordinates not set</span>
                    )}
                  </p>
                </div>
                <span className="text-[10.5px] text-dim">Select a marker or earthquake to inspect it</span>
              </div>
            ) : (
              <p className="text-[11px] text-dim">
                Add a saved place to plot it on the globe. Select an earthquake marker to inspect its epicentre.
              </p>
            )}
          </div>
          <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2">
            <SourceMeta provider="USGS + device places" fetchedAt={data.quakes.fetchedAt} stale={data.quakes.stale} demo={data.quakes.demo} showIcon={false} note="schematic globe" />
            <span className="text-[10px] text-dim">Auto-rotation pauses on a selected event</span>
          </div>
        </section>

        {/* Right column */}
        <div className="order-3 grid gap-4 md:grid-cols-2 xl:grid-cols-1">
          {/* Live weather */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader
              title="Live weather"
              subtitle={activePlace ? activePlace.label : 'Open-Meteo · current conditions'}
              icon={<CloudSun className="size-[15px]" aria-hidden />}
              action={<PanelLink to="/weather" label="Open" />}
            />
            <div className="min-h-[80px] flex-1">
              {data.weather.status === 'loading' ? <LoadingState label="Loading weather" rows={2} /> : null}
              {data.weather.error ? (
                <ErrorState description="Open-Meteo did not answer. No substitute data is shown." onRetry={data.weather.refresh} className="py-6" />
              ) : null}
              {data.weather.status === 'ready' && current ? (
                <div className="grid grid-cols-2 gap-4 p-4">
                  <Metric label="Temperature" value={formatNumber(current.temperature_2m, 1)} unit={units?.temperature_2m} hint={activePlace?.label ?? 'Selected place'} />
                  <Metric label="Conditions" value={weatherCodeLabel(current.weather_code)} hint={`WMO ${current.weather_code}`} />
                  <Metric label="Humidity" value={current.relative_humidity_2m} unit="%" hint="Relative humidity" />
                  <Metric label="Wind" value={current.wind_speed_10m} unit={units?.wind_speed_10m ?? 'km/h'} hint="10 m wind speed" />
                </div>
              ) : null}
              {!activeCoordinates && data.weather.status === 'idle' ? (
                <NotConnectedState
                  provider="Open-Meteo"
                  feature="Weather"
                  phase="Location required"
                  note={activePlace ? `Add coordinates to ${activePlace.label} to request a forecast.` : 'Select or add a saved place with coordinates to request a forecast.'}
                  compact
                />
              ) : null}
            </div>
            <CardFooter className="py-2">
              <SourceMeta provider="Open-Meteo" fetchedAt={data.weather.fetchedAt} stale={data.weather.stale} demo={data.weather.demo} showIcon={false} />
            </CardFooter>
          </Card>

          {/* Currency */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader
              title="Currency rates"
              subtitle="Frankfurter · daily reference"
              icon={<ArrowLeftRight className="size-[15px]" aria-hidden />}
              action={<PanelLink to="/currency" label="Open" />}
            />
            <div className="min-h-[80px] flex-1">
              {data.currency.status === 'loading' ? <LoadingState label="Loading reference rate" rows={2} /> : null}
              {data.currency.error ? (
                <ErrorState description="Frankfurter did not answer. No substitute rate is shown." onRetry={data.currency.refresh} className="py-6" />
              ) : null}
              {quote ? (
                <div className="p-4">
                  <div className="ap-telemetry-label">EUR → USD</div>
                  <p className="ap-numeric mt-2 text-[24px] leading-none text-ink">
                    1 EUR = {formatNumber(quote.rate, 5)} <span className="text-[12px] text-dim">USD</span>
                  </p>
                  <p className="mt-2 text-[10.5px] text-dim">Reference rate dated {quote.date} · not tick data</p>
                </div>
              ) : null}
            </div>
            <CardFooter className="py-2">
              <SourceMeta provider="Frankfurter" fetchedAt={data.currency.fetchedAt} stale={data.currency.stale} demo={data.currency.demo} showIcon={false} />
            </CardFooter>
          </Card>

          {/* Air quality */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader
              title="Air quality"
              subtitle="OpenAQ · station measurements"
              icon={<Wind className="size-[15px]" aria-hidden />}
              action={<PanelLink to="/air" label="Open" />}
            />
            {demoAir ? (
              <div className="grid grid-cols-2 gap-4 p-4">
                <Metric label="PM2.5" value={formatNumber(demoAir.pm25, 1)} unit="µg/m³" hint={demoAir.station} />
                <Metric label="PM10" value={formatNumber(demoAir.pm10, 1)} unit="µg/m³" hint={`${demoAir.distanceKm} km away`} />
              </div>
            ) : null}
            {!demoAir && data.air.status === 'loading' ? <LoadingState label="Loading modeled air quality" rows={2} /> : null}
            {!demoAir && data.air.error ? (
              <ErrorState description="Open-Meteo Air Quality did not answer. No substitute reading is shown." onRetry={data.air.refresh} className="py-6" />
            ) : null}
            {!demoAir && liveAir ? (
              <div className="grid grid-cols-2 gap-4 p-4">
                <Metric label="PM2.5" value={liveAir.current.pm25 !== null ? formatNumber(liveAir.current.pm25, 1) : null} unit={liveAir.units.pm25} hint="Modeled estimate · CAMS" />
                <Metric label="PM10" value={liveAir.current.pm10 !== null ? formatNumber(liveAir.current.pm10, 1) : null} unit={liveAir.units.pm10} hint="Modeled estimate · CAMS" />
              </div>
            ) : null}
            {!demoAir && !activeCoordinates && data.air.status === 'idle' ? (
              <NotConnectedState
                provider="Open-Meteo Air Quality"
                feature="Air quality"
                phase="Location required"
                note="Select a saved place with coordinates to load a modeled air-quality estimate."
                compact
              />
            ) : null}
            {!demoAir && activeCoordinates ? (
              <CardFooter className="py-2">
                <SourceMeta provider="Open-Meteo Air Quality · CAMS" fetchedAt={data.air.fetchedAt} stale={data.air.stale} demo={data.air.demo} showIcon={false} note="modeled estimate" />
              </CardFooter>
            ) : null}
          </Card>

          {/* Country intelligence */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader
              title="Country intelligence"
              subtitle="REST Countries · profiles"
              icon={<Globe2 className="size-[15px]" aria-hidden />}
              action={<PanelLink to="/countries" label="Open" />}
            />
            {preferences.demoMode && demoCountry ? (
              <div className="p-4">
                <div className="ap-telemetry-label">{demoCountry.flag} {demoCountry.name}</div>
                <p className="ap-numeric mt-2 text-[18px] leading-none text-ink">
                  {formatNumber(demoCountry.population, 0)} <span className="text-[11px] text-dim">people</span>
                </p>
                <p className="mt-2 text-[10.5px] text-dim">Capital {demoCountry.capital} · {demoCountry.region} · demo profile</p>
              </div>
            ) : null}
            {!preferences.demoMode && data.countries.status === 'loading' ? <LoadingState label="Loading country dataset" rows={2} /> : null}
            {!preferences.demoMode && data.countries.error ? (
              <ErrorState description="Country dataset did not answer. No substitute profile is shown." onRetry={data.countries.refresh} className="py-6" />
            ) : null}
            {!preferences.demoMode && activeCountry ? (
              <div className="p-4">
                <div className="ap-telemetry-label">{activeCountry.flag} {activeCountry.name}</div>
                <p className="ap-numeric mt-2 text-[18px] leading-none text-ink">
                  {formatNumber(activeCountry.population, 0)} <span className="text-[11px] text-dim">people</span>
                </p>
                <p className="mt-2 text-[10.5px] text-dim">
                  Capital {activeCountry.capital.join(', ') || '—'} · {activeCountry.region}
                  {activeCountry.callingCodes.length ? ` · ${activeCountry.callingCodes[0]}` : ''}
                </p>
              </div>
            ) : null}
            {!preferences.demoMode && data.countries.status === 'ready' && !activeCountry ? (
              <div className="p-4 text-[11px] leading-relaxed text-muted">
                {activePlace?.countryCode
                  ? `No country record matched ${activePlace.countryCode}.`
                  : 'Select a location added through place search to link its country profile, or open the explorer.'}
                <span className="mt-1 block text-[10.5px] text-dim">{data.countries.data?.length ?? 0} live country profiles ready</span>
              </div>
            ) : null}
            {!preferences.demoMode ? (
              <CardFooter className="py-2">
                <SourceMeta provider="REST Countries dataset · ODbL via jsDelivr" fetchedAt={data.countries.fetchedAt} stale={data.countries.stale} demo={data.countries.demo} showIcon={false} />
              </CardFooter>
            ) : null}
          </Card>
        </div>
      </div>

      {/* Lower deck: saved places and provider status */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader
            title="Saved locations"
            subtitle={defaultPlace ? `Default: ${defaultPlace.label}` : 'Stored in this browser'}
            icon={<MapPin className="size-[15px]" aria-hidden />}
            action={
              <Button
                size="sm"
                variant="ghost"
                icon={<Plus className="size-3.5" aria-hidden />}
                onClick={() => setDialogOpen(true)}
              >
                Add
              </Button>
            }
          />
          {locations.length === 0 ? (
            <EmptyState
              icon={<MapPin className="size-[18px]" aria-hidden />}
              title="No places tracked yet"
              description="Add a city or coordinate to see it on the globe and keep it one click away across weather and map."
              action={
                <Button size="sm" variant="secondary" onClick={() => setDialogOpen(true)}>
                  Add a location
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {locations.slice(0, 5).map((place) => (
                <li key={place.id} className="group flex items-start justify-between gap-2 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => select(place.id)}
                    className="min-w-0 flex-1 text-left"
                    aria-label={`Use ${place.label}`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[12.5px] font-medium text-ink">{place.label}</span>
                      {place.id === defaultId ? (
                        <Star className="size-3 shrink-0 text-accent" aria-label="Default location" />
                      ) : null}
                      {place.id === selectedId ? <Badge tone="ok">In use</Badge> : null}
                    </span>
                    <span className="ap-numeric mt-0.5 block text-[10.5px] text-dim">
                      {hasCoordinates(place) ? coordsLabel(place.latitude, place.longitude) : 'Coordinates not set'}
                    </span>
                    {place.note ? <span className="mt-0.5 block truncate text-[10.5px] text-dim">{place.note}</span> : null}
                  </button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="opacity-70 group-hover:opacity-100"
                    onClick={() => remove(place.id)}
                    aria-label={`Remove ${place.label}`}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <CardFooter className="py-2">
            <SourceMeta provider="This device" fetchedAt={null} note="no server storage yet" showIcon={false} />
            <Link to="/saved" className="text-[11px] text-accent-strong hover:text-accent">
              Manage
            </Link>
          </CardFooter>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Provider status" subtitle={`${connectedCount} source${connectedCount === 1 ? '' : 's'} returned data in this view`} />
          <ul className="grid divide-y divide-line/70 text-[11.5px] sm:grid-cols-2 sm:divide-y-0">
            {providerRows.map((provider) => (
              <li key={provider.name} className="flex items-center justify-between gap-3 border-line/70 px-4 py-2 sm:border-b">
                <div className="min-w-0">
                  <span className="block text-muted">{provider.name}</span>
                  <span className="block truncate text-[10px] text-dim">{provider.detail}</span>
                </div>
                <Badge tone={toneForStatus(provider.status, provider.stale, provider.demo)} dot>
                  {statusLabel(provider.status, provider.stale, provider.demo)}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <LocationDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={add} />
    </Page>
  );
}
