import { useCallback, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { WidgetBlock } from '@/components/dashboard/WidgetBlock';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader, Section } from '@/components/ui/Page';
import { Switch } from '@/components/ui/Switch';
import { Metric } from '@/components/ui/Provenance';
import { WIDGETS, useWidgetLayout, widgetById } from '@/features/dashboard/widgets';
import { useDashboardData } from '@/features/dashboard/useDashboardData';
import { DailyBriefing } from '@/features/intelligence/DailyBriefing';
import { hasCoordinates, useSavedLocations } from '@/features/saved/useSavedLocations';
import { formatDateTime, formatNumber } from '@/lib/format';
import { weatherCodeLabel } from '@/lib/weather';
import { cn } from '@/lib/cn';
import type { PanelState } from '@/components/ui/States';

function stateFor(status: 'idle' | 'loading' | 'ready' | 'error', hasData = true): PanelState {
  if (status === 'idle') return 'not_configured';
  if (status === 'loading') return 'loading';
  if (status === 'error') return 'error';
  return hasData ? 'ready' : 'empty';
}

export function MyDashboard() {
  const { layout, toggleHidden, move, reset } = useWidgetLayout();
  const { locations, selectedId, defaultId } = useSavedLocations();
  const [customising, setCustomising] = useState(false);
  const activePlace = locations.find((place) => place.id === selectedId)
    ?? locations.find((place) => place.id === defaultId)
    ?? null;
  const coordinates = activePlace && hasCoordinates(activePlace)
    ? { latitude: activePlace.latitude, longitude: activePlace.longitude }
    : null;
  const data = useDashboardData(coordinates);

  const visible = layout.order
    .map((id) => widgetById(id))
    .filter((widget): widget is NonNullable<typeof widget> => Boolean(widget) && !layout.hidden.includes(widget!.id));

  const renderWidget = useCallback((widget: (typeof WIDGETS)[number]) => {
    const route = widget.id === 'quakes' ? '/earthquakes' : widget.id === 'briefing' ? '/assistant' : `/${widget.id}`;
    if (widget.id === 'weather') {
      const current = data.weather.data?.current;
      const units = data.weather.data?.current_units;
      return (
        <WidgetBlock key={widget.id} widget={widget} route={route} state={stateFor(data.weather.status, Boolean(current))} fetchedAt={data.weather.fetchedAt} stale={data.weather.stale} demo={data.weather.demo} onRetry={data.weather.refresh} notConfiguredNote={`Add coordinates to ${activePlace?.label ?? 'a saved place'} to request weather.`}>
          {current ? <div className="grid grid-cols-2 gap-3 p-4"><Metric label="Temperature" value={formatNumber(current.temperature_2m, 1)} unit={units?.temperature_2m} hint={activePlace?.label ?? 'Selected place'} /><Metric label="Conditions" value={weatherCodeLabel(current.weather_code)} hint={`WMO ${current.weather_code}`} /><Metric label="Humidity" value={current.relative_humidity_2m} unit="%" /><Metric label="Wind" value={current.wind_speed_10m} unit={units?.wind_speed_10m ?? 'km/h'} /></div> : null}
        </WidgetBlock>
      );
    }
    if (widget.id === 'quakes') {
      const events = data.quakes.data ?? [];
      return (
        <WidgetBlock key={widget.id} widget={widget} route={route} state={stateFor(data.quakes.status, events.length > 0)} fetchedAt={data.quakes.fetchedAt} stale={data.quakes.stale} demo={data.quakes.demo} onRetry={data.quakes.refresh}>
          <ul className="divide-y divide-line">{events.slice(0, 3).map((event) => <li key={event.id} className="flex items-start gap-2 px-4 py-2.5"><Badge tone="warn">M {event.magnitude.toFixed(1)}</Badge><div className="min-w-0"><span className="block truncate text-[11.5px] text-ink">{event.place}</span><time className="text-[10px] text-dim">{formatDateTime(event.time, 'UTC')} UTC</time></div></li>)}</ul>
        </WidgetBlock>
      );
    }
    if (widget.id === 'currency') {
      const quote = data.currency.data;
      return <WidgetBlock key={widget.id} widget={widget} route={route} state={stateFor(data.currency.status, Boolean(quote))} fetchedAt={data.currency.fetchedAt} stale={data.currency.stale} demo={data.currency.demo} onRetry={data.currency.refresh}>{quote ? <div className="p-4"><p className="ap-numeric text-[17px] text-ink">1 {quote.base} = {formatNumber(quote.rate, 5)} {quote.quote}</p><p className="mt-1 text-[10px] text-dim">Reference rate dated {quote.date}</p></div> : null}</WidgetBlock>;
    }
    if (widget.id === 'news') {
      const articles = data.news.data ?? [];
      return <WidgetBlock key={widget.id} widget={widget} route={route} state={stateFor(data.news.status, articles.length > 0)} fetchedAt={data.news.fetchedAt} stale={data.news.stale} demo={data.news.demo} onRetry={data.news.refresh}><ul className="divide-y divide-line">{articles.slice(0, 3).map((article) => <li key={article.url} className="px-4 py-2.5"><a href={article.url} target="_blank" rel="noreferrer" className="block text-[11.5px] leading-snug text-ink hover:text-accent-strong">{article.title}</a><span className="mt-1 block text-[10px] text-dim">{article.domain}</span></li>)}</ul></WidgetBlock>;
    }
    if (widget.id === 'space') {
      const picture = data.space.data;
      return <WidgetBlock key={widget.id} widget={widget} route={route} state={stateFor(data.space.status, Boolean(picture))} fetchedAt={data.space.fetchedAt} stale={data.space.stale} demo={data.space.demo} onRetry={data.space.refresh}>{picture ? <div className="p-4"><p className="text-[12px] font-medium text-ink">{picture.title}</p><p className="mt-1 text-[10px] text-dim">{picture.date}{picture.credit ? ` · ${picture.credit}` : ''}</p><a href={picture.permalink} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[10.5px] text-accent-strong">Open NASA entry</a></div> : null}</WidgetBlock>;
    }
    if (widget.id === 'map') {
      return <WidgetBlock key={widget.id} widget={widget} route="/map" state="ready" footer={<span className="text-[10px] text-dim">{locations.length} saved places</span>}><div className="p-4 text-[11px] text-muted">The interactive map shows saved coordinates and can load the USGS earthquake layer.</div></WidgetBlock>;
    }
    if (widget.id === 'saved') {
      return <WidgetBlock key={widget.id} widget={widget} route="/saved" state={locations.length ? 'ready' : 'empty'} showSource={false}><ul className="divide-y divide-line">{locations.slice(0, 3).map((place) => <li key={place.id} className="px-4 py-2 text-[11.5px] text-ink">{place.label}<span className="ml-2 text-[10px] text-dim">{hasCoordinates(place) ? `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}` : 'Coordinates not set'}</span></li>)}</ul></WidgetBlock>;
    }
    if (widget.id === 'briefing') {
      return (
        <WidgetBlock key={widget.id} widget={widget} route={route} state="ready" showSource={false}>
          <DailyBriefing compact />
        </WidgetBlock>
      );
    }
    if (widget.id === 'air') {
      const air = data.air.data?.current;
      return (
        <WidgetBlock
          key={widget.id}
          widget={widget}
          route={route}
          state={stateFor(data.air.status, Boolean(air))}
          fetchedAt={data.air.fetchedAt}
          stale={data.air.stale}
          demo={data.air.demo}
          onRetry={data.air.refresh}
          notConfiguredNote={`Add coordinates to ${activePlace?.label ?? 'a saved place'} to load a modeled air-quality estimate.`}
        >
          {air ? (
            <div className="grid grid-cols-2 gap-3 p-4">
              <Metric label="PM2.5" value={air.pm25 ?? null} unit={data.air.data?.units.pm25 ?? 'µg/m³'} hint="Modeled estimate · CAMS" />
              <Metric label="PM10" value={air.pm10 ?? null} unit={data.air.data?.units.pm10 ?? 'µg/m³'} hint="Modeled estimate · CAMS" />
              <Metric label="US AQI" value={air.usAqi ?? null} hint="Provider value" />
              <Metric label="Model time" value={air.time ? formatDateTime(new Date(air.time)) : null} hint={data.air.data?.timezone ?? 'Local timezone'} />
            </div>
          ) : null}
        </WidgetBlock>
      );
    }
    const provider = 'This widget needs a connected provider.';
    return <WidgetBlock key={widget.id} widget={widget} route={route} state="not_configured" notConfiguredNote={provider} />;
  }, [activePlace?.label, data, locations]);

  return (
    <Page className="space-y-6">
      <PageHeader
        eyebrow="Personal workspace"
        title="Your dashboard"
        description="Choose what you see and the order you see it in. Public provider widgets use the same live data as the global dashboard; layout is stored in this browser."
        actions={
          <>
            <Button
              variant={customising ? 'primary' : 'secondary'}
              onClick={() => setCustomising((value) => !value)}
              icon={customising ? <Eye className="size-3.5" aria-hidden /> : <EyeOff className="size-3.5" aria-hidden />}
            >
              {customising ? 'Finish customising' : 'Customise layout'}
            </Button>
            <Button variant="ghost" icon={<RotateCcw className="size-3.5" aria-hidden />} onClick={reset}>
              Reset
            </Button>
          </>
        }
        meta={
          <>
            <Badge tone="neutral">{visible.length} of {WIDGETS.length} widgets visible</Badge>
            <Badge tone="accent">Saved locally</Badge>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_290px]">
        <div className={cn('grid gap-4', customising ? 'md:grid-cols-2' : 'md:grid-cols-2')}>
          {visible.length === 0 ? (
            <Card className="md:col-span-2">
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <p className="text-[13px] font-medium text-ink">Every widget is hidden</p>
                <p className="mt-1 max-w-sm text-[11.5px] text-dim">
                  Turn at least one widget back on to see your dashboard.
                </p>
                <Button className="mt-4" variant="primary" onClick={() => setCustomising(true)}>
                  Open the widget list
                </Button>
              </div>
            </Card>
          ) : (
            visible.map((widget) => (
              <div key={widget.id} className="relative">
                {renderWidget(widget)}
                {customising ? (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-accent/25 bg-accent-soft/40 px-2 py-1.5">
                    <span className="text-[10.5px] text-accent-strong">Position {layout.order.indexOf(widget.id) + 1}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Move ${widget.title} up`}
                        onClick={() => move(widget.id, -1)}
                      >
                        <ChevronUp className="size-3.5" aria-hidden />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Move ${widget.title} down`}
                        onClick={() => move(widget.id, 1)}
                      >
                        <ChevronDown className="size-3.5" aria-hidden />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleHidden(widget.id)}>
                        Hide
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Widgets" subtitle="Visibility and order" />
            <ul className="divide-y divide-line">
              {layout.order.map((id, index) => {
                const widget = widgetById(id);
                if (!widget) return null;
                const hidden = layout.hidden.includes(id);
                return (
                  <li key={id} className="flex items-center justify-between gap-2 px-3.5 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="ap-numeric w-4 shrink-0 text-[10px] text-dim">{index + 1}</span>
                      <widget.icon className="size-3.5 shrink-0 text-dim" aria-hidden />
                      <span className={cn('truncate text-[11.5px]', hidden ? 'text-dim line-through' : 'text-muted')}>
                        {widget.title}
                      </span>
                    </div>
                    <Switch
                      checked={!hidden}
                      onChange={() => toggleHidden(id)}
                      label={`Show ${widget.title}`}
                      hideLabel
                    />
                  </li>
                );
              })}
            </ul>
          </Card>

          <Section title="How customisation works">
            <div className="rounded-md border border-line bg-surface p-3.5 text-[11px] leading-relaxed text-dim">
              Order and visibility are stored in this browser. Account sync is unavailable until a server and sign-in service are configured.
            </div>
          </Section>
        </aside>
      </div>
    </Page>
  );
}
