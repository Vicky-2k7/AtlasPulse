import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, CloudSun, Droplets, MapPin, Plus, Sunrise, Sunset, Wind } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Metric, SourceMeta } from '@/components/ui/Provenance';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { Segmented } from '@/components/ui/Tabs';
import { SeriesChart } from '@/components/ui/SeriesChart';
import { getWeather, type WeatherData } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { LocationToolbar } from '@/features/locations/LocationToolbar';
import { hasCoordinates, useSavedLocations, type SavedLocation } from '@/features/saved/useSavedLocations';
import { temperatureLabel, usePreferences } from '@/features/preferences/usePreferences';
import { coordsLabel } from '@/lib/format';
import { weatherCodeLabel } from '@/lib/weather';
import { useClock } from '@/hooks/useClock';

function timeInZone(date: Date, timeZone: string | undefined): string {
  if (!timeZone) return '—';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    }).format(date);
  } catch {
    return '—';
  }
}

interface DailyRow {
  date: string;
  condition: string;
  high: string;
  low: string;
  precipitation: string;
  sunrise: string;
  sunset: string;
}

const DAILY_COLUMNS: readonly Column<DailyRow>[] = [
  { key: 'date', header: 'Day', render: (row) => row.date },
  { key: 'condition', header: 'Conditions', render: (row) => row.condition },
  { key: 'high', header: 'High', render: (row) => row.high, align: 'right', mono: true },
  { key: 'low', header: 'Low', render: (row) => row.low, align: 'right', mono: true },
  { key: 'precipitation', header: 'Rain', render: (row) => row.precipitation, align: 'right', mono: true },
  { key: 'sunrise', header: 'Sunrise', render: (row) => row.sunrise, align: 'right', mono: true },
  { key: 'sunset', header: 'Sunset', render: (row) => row.sunset, align: 'right', mono: true },
];

function temperature(value: number, unit: string) {
  const converted = unit === '°F' ? (value * 9) / 5 + 32 : value;
  return converted.toFixed(1);
}

function clockTime(value: string) {
  return value.slice(11, 16) || '—';
}

function localDay(value: string) {
  return new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${value}T00:00:00Z`),
  );
}

function dailyRows(data: WeatherData, unit: string): DailyRow[] {
  return data.daily.time.map((date, index) => ({
    date: localDay(date),
    condition: weatherCodeLabel(data.daily.weather_code[index] ?? -1),
    high: `${temperature(data.daily.temperature_2m_max[index] ?? Number.NaN, unit)} ${unit}`,
    low: `${temperature(data.daily.temperature_2m_min[index] ?? Number.NaN, unit)} ${unit}`,
    precipitation: `${(data.daily.precipitation_sum[index] ?? 0).toFixed(1)} mm`,
    sunrise: clockTime(data.daily.sunrise[index] ?? ''),
    sunset: clockTime(data.daily.sunset[index] ?? ''),
  }));
}

export function Weather() {
  const clock = useClock();
  const { locations, selected, selectedId, defaultId, add, update, select } = useSavedLocations();
  const { preferences, update: updatePreference } = usePreferences();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SavedLocation | null>(null);
  const unit = temperatureLabel(preferences.temperatureUnit);
  const latitude = selected?.latitude ?? null;
  const longitude = selected?.longitude ?? null;
  const weatherKey = latitude !== null && longitude !== null ? `weather:${latitude}:${longitude}` : null;
  const loadWeather = useCallback(
    (signal: AbortSignal) => getWeather(latitude ?? 0, longitude ?? 0, signal),
    [latitude, longitude],
  );
  const weather = useProviderData(weatherKey, loadWeather);
  const data = weather.data;
  const rows = data ? dailyRows(data, unit) : [];
  const panelState = weather.status === 'loading' ? 'loading' : weather.status === 'error' ? 'error' : data ? 'ready' : 'empty';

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
            <CloudSun className="size-3.5" aria-hidden />
            Explore · Weather
          </>
        }
        title="Weather explorer"
        description="Current conditions, hourly detail and a daily forecast for any place you track. Weather data comes from Open-Meteo and is attributed on every panel."
        actions={
          <Segmented
            ariaLabel="Temperature unit"
            value={preferences.temperatureUnit}
            onChange={(value) => updatePreference('temperatureUnit', value)}
            options={[
              { value: 'celsius', label: '°C' },
              { value: 'fahrenheit', label: '°F' },
            ]}
          />
        }
        meta={
          <>
            <Badge tone="neutral">Open-Meteo</Badge>
            <Badge tone={weather.status === 'ready' ? (weather.demo ? 'accent' : weather.stale ? 'warn' : 'ok') : weather.status === 'error' ? 'danger' : 'warn'} dot>
              {weather.status === 'ready' ? (weather.demo ? 'Demo data' : weather.stale ? 'Stale data' : 'Connected') : weather.status === 'error' ? 'Source error' : selected ? 'Loading' : 'Location required'}
            </Badge>
            {weather.demo ? <Badge tone="accent" dot>Demo dataset</Badge> : null}
            {selected ? <Badge tone="accent">{selected.label}</Badge> : null}
            <span className="text-[10.5px] text-dim">
              Free tier is non-commercial; a paid plan is needed to launch commercially.
            </span>
          </>
        }
      />

      <LocationToolbar
        locations={locations}
        selectedId={selectedId}
        defaultId={defaultId}
        onSelect={select}
        onAdd={openAdd}
      />

      {!selected ? (
        <Card>
          <EmptyState
            icon={<MapPin className="size-[18px]" aria-hidden />}
            title="Choose a place to start"
            description="Weather needs a location. Track one now; it is saved in this browser and used across the dashboard, air quality and map."
            action={
              <Button variant="primary" icon={<Plus className="size-3.5" aria-hidden />} onClick={openAdd}>
                Add a location
              </Button>
            }
          />
        </Card>
      ) : !hasCoordinates(selected) ? (
        <Card>
          <EmptyState
            icon={<MapPin className="size-[18px]" aria-hidden />}
            title="This location has no coordinates"
            description={`Weather is requested for a coordinate pair. “${selected.label}” is saved, but it needs a latitude and longitude before a forecast can be requested.`}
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
        </Card>
      ) : (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-[1.15fr_1fr]">
            <Card>
              <CardHeader
                title={selected.label}
                subtitle={`${coordsLabel(selected.latitude, selected.longitude)}${
                  selected.placeName ? ` · ${selected.placeName}` : ''
                }`}
                icon={<MapPin className="size-[15px]" aria-hidden />}
                action={
                  <Badge tone={weather.status === 'ready' ? (weather.stale ? 'warn' : 'ok') : weather.status === 'error' ? 'danger' : 'warn'} dot>
                    {weather.status === 'ready' ? (weather.stale ? 'Stale data' : 'Connected') : weather.status === 'error' ? 'Source error' : 'Loading'}
                  </Badge>
                }
              />
              {weather.status === 'loading' ? <LoadingState label="Fetching current conditions" rows={2} /> : null}
              {weather.error ? <ErrorState code={weather.error.code} description={weather.error.message} onRetry={weather.refresh} /> : null}
              {weather.warning ? (
                <p className="mx-4 mb-3 rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-[11px] text-warn">
                  Showing cached data because the latest request failed: {weather.warning}
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3">
                <Metric label="Temperature" value={data ? temperature(data.current.temperature_2m, unit) : null} unit={unit} hint="Current air temperature" />
                <Metric label="Feels like" value={data ? temperature(data.current.apparent_temperature, unit) : null} unit={unit} hint="Apparent temperature" />
                <Metric label="Humidity" value={data?.current.relative_humidity_2m ?? null} unit="%" hint="Relative humidity" />
                <Metric label="Wind" value={data?.current.wind_speed_10m ?? null} unit={data?.current_units.wind_speed_10m ?? 'km/h'} hint="10 m wind speed" />
                <Metric label="Precipitation" value={data?.current.precipitation ?? null} unit={data?.current_units.precipitation ?? 'mm'} hint="Current precipitation" />
                <Metric label="Condition" value={data ? weatherCodeLabel(data.current.weather_code) : null} hint={data ? `WMO ${data.current.weather_code}` : 'Weather code'} />
              </div>
              <CardFooter>
                <SourceMeta provider="Open-Meteo" fetchedAt={weather.fetchedAt} stale={weather.stale} demo={weather.demo} note="15 min memory cache" />
                <span className="text-[10.5px] text-dim">Weather data by Open-Meteo.com</span>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader
                title="Sun and daylight"
                subtitle="Daily ephemeris"
                icon={<Sunrise className="size-[15px]" aria-hidden />}
              />
              <div className="divide-y divide-line">
                {[
                  { icon: Clock, label: 'Local time', value: data ? timeInZone(clock, data.timezone) : '—' },
                  { icon: Sunrise, label: 'Sunrise', value: data?.daily.sunrise[0] ? clockTime(data.daily.sunrise[0]) : '—' },
                  { icon: Sunset, label: 'Sunset', value: data?.daily.sunset[0] ? clockTime(data.daily.sunset[0]) : '—' },
                  { icon: Droplets, label: 'Daylight', value: data?.daily.sunrise[0] && data.daily.sunset[0] ? `${((Date.parse(data.daily.sunset[0]) - Date.parse(data.daily.sunrise[0])) / 3_600_000).toFixed(1)} h` : '—' },
                  { icon: Wind, label: 'Timezone', value: data?.timezone || selected.timezone || '—' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
                    <span className="flex items-center gap-2 text-[11.5px] text-muted">
                      <row.icon className="size-3.5 text-dim" aria-hidden />
                      {row.label}
                    </span>
                    <span className="ap-numeric text-[12px] text-dim">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5">
                <SourceMeta provider="Open-Meteo" fetchedAt={weather.fetchedAt} stale={weather.stale} demo={weather.demo} />
                <span className="text-[10.5px] text-dim">Weather data by Open-Meteo.com</span>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartFrame
              title="Next 24 hours"
              subtitle={`Hourly temperature (${unit}) and precipitation probability`}
              state={panelState}
              provider="Open-Meteo"
              fetchedAt={weather.fetchedAt}
              demo={weather.demo}
              height={230}
              onRetry={weather.refresh}
            >
              {data ? (
                <SeriesChart
                  ariaLabel={`Hourly temperature for ${selected.label}`}
                  series={[{
                    label: `Temperature (${unit})`,
                    values: data.hourly.temperature_2m.slice(0, 24).map((value) => unit === '°F' ? (value * 9) / 5 + 32 : value),
                  }]}
                  labels={data.hourly.time.slice(0, 24).map(clockTime)}
                  unit={unit}
                />
              ) : null}
            </ChartFrame>
            <ChartFrame
              title="Seven-day outlook"
              subtitle="Daily maximum and minimum, with precipitation"
              state={panelState}
              provider="Open-Meteo"
              fetchedAt={weather.fetchedAt}
              demo={weather.demo}
              height={230}
              onRetry={weather.refresh}
            >
              {data ? (
                <SeriesChart
                  ariaLabel={`Seven-day temperature outlook for ${selected.label}`}
                  series={[
                    {
                      label: `High (${unit})`,
                      values: data.daily.temperature_2m_max.map((value) => unit === '°F' ? (value * 9) / 5 + 32 : value),
                    },
                    {
                      label: `Low (${unit})`,
                      values: data.daily.temperature_2m_min.map((value) => unit === '°F' ? (value * 9) / 5 + 32 : value),
                    },
                  ]}
                  labels={data.daily.time.map(localDay)}
                  unit={unit}
                />
              ) : null}
            </ChartFrame>
          </div>

          <Card>
            <CardHeader
              title="Daily detail"
              subtitle="Forecast rows, newest day first"
              action={
                <Link to="/air" className={buttonClasses('ghost', 'sm')}>
                  Air quality for this place
                </Link>
              }
            />
            <div className="p-4">
              {weather.status === 'loading' ? <LoadingState label="Fetching daily forecast" rows={3} /> : null}
              {weather.error && !data ? <ErrorState code={weather.error.code} description={weather.error.message} onRetry={weather.refresh} /> : null}
              {data && rows.length > 0 ? <DataTable columns={DAILY_COLUMNS} rows={rows} rowKey={(row) => row.date} caption="Seven-day weather forecast" /> : null}
              {weather.status === 'ready' && rows.length === 0 ? <EmptyState title="No forecast days returned" description="Open-Meteo returned no daily forecast for this location." /> : null}
            </div>
          </Card>
        </>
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
