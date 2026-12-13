import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, MapPin, Plus, Settings2, Star } from 'lucide-react';
import { WidgetBlock } from '@/components/dashboard/WidgetBlock';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { useSavedLocations } from '@/features/saved/useSavedLocations';
import { widgetById } from '@/features/dashboard/widgets';
import { useClock } from '@/hooks/useClock';
import { coordsLabel } from '@/lib/format';

// Single-column widgets fill the two-column rows first, so a wide card never
// leaves a hole beside it.
const DASHBOARD_WIDGETS = ['weather', 'quakes', 'currency', 'air', 'space', 'map', 'news', 'briefing'] as const;

export function Dashboard() {
  const now = useClock();
  const { locations, selectedId, defaultId, add, remove, select } = useSavedLocations();
  const [dialogOpen, setDialogOpen] = useState(false);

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

  return (
    <Page className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <CalendarClock className="size-3.5" aria-hidden />
            Global overview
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
            <Badge tone="warn" dot>
              8 sources planned, 0 connected
            </Badge>
            <span className="text-[10.5px] text-dim">Local time from this device</span>
          </>
        }
      />

      {/* Metric strip: slots exist, values do not */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        {[
          {
            label: 'Weather',
            hint: 'Open-Meteo · Phase 3',
            sub: defaultPlace ? `For ${defaultPlace.label}` : 'Nearest saved place',
          },
          { label: 'Earthquakes, 24 h', hint: 'USGS · Phase 3', sub: 'Magnitude 4.5 and above' },
          { label: 'Reference rate', hint: 'Frankfurter · Phase 3', sub: 'Daily, not tick data' },
          { label: 'Air quality', hint: 'OpenAQ · Phase 3', sub: 'PM2.5 from nearest station' },
        ].map((slot) => (
          <div key={slot.label} className="bg-surface px-4 py-3.5">
            <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{slot.label}</div>
            <div className="ap-numeric mt-2 text-[22px] leading-none text-dim">—</div>
            <div className="mt-2 truncate text-[10px] text-dim">{slot.hint}</div>
            <div className="truncate text-[10px] text-dim/70">{slot.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
        <div className="grid gap-4 md:grid-cols-2">
          {DASHBOARD_WIDGETS.map((id) => {
            const widget = widgetById(id);
            if (!widget) return null;
            return (
              <WidgetBlock
                key={id}
                widget={widget}
                route={
                  id === 'weather'
                    ? '/weather'
                    : id === 'news'
                      ? '/news'
                      : id === 'quakes'
                        ? '/earthquakes'
                        : id === 'currency'
                          ? '/currency'
                          : id === 'air'
                            ? '/air'
                            : id === 'space'
                              ? '/space'
                              : id === 'map'
                                ? '/map'
                                : '/assistant'
                }
                className={id === 'news' || id === 'briefing' ? 'md:col-span-2' : undefined}
              />
            );
          })}
        </div>

        {/* Saved places: real, device-local, fully working */}
        <div className="space-y-4">
          <Card>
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
                description="Add a city or coordinate to keep it one click away across the dashboard, weather and map."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setDialogOpen(true)}>
                    Add a location
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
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
                        {coordsLabel(place.latitude, place.longitude)}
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
            <CardFooter>
              <SourceMeta provider="This device" fetchedAt={null} note="no server storage yet" showIcon={false} />
              <Link to="/saved" className="text-[11px] text-accent-strong hover:text-accent">
                Manage
              </Link>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader title="Provider status" subtitle="Phase 1: nothing connected" />
            <ul className="divide-y divide-line text-[11.5px]">
              {['Open-Meteo', 'GDELT', 'USGS', 'Frankfurter', 'OpenAQ', 'NASA'].map((provider) => (
                <li key={provider} className="flex items-center justify-between px-4 py-2">
                  <span className="text-muted">{provider}</span>
                  <Badge tone="neutral" dot>
                    Not connected
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <LocationDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={add} />
    </Page>
  );
}
