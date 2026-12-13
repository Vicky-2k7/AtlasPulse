import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CloudSun, Droplets, MapPin, Plus, Sunrise, Sunset, Wind } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { Metric, SourceMeta } from '@/components/ui/Provenance';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, NotConnectedState } from '@/components/ui/States';
import { Segmented } from '@/components/ui/Tabs';
import { LocationDialog } from '@/features/locations/LocationDialog';
import { LocationToolbar } from '@/features/locations/LocationToolbar';
import { hasCoordinates, useSavedLocations, type SavedLocation } from '@/features/saved/useSavedLocations';
import { temperatureLabel, usePreferences } from '@/features/preferences/usePreferences';
import { coordsLabel } from '@/lib/format';

export function Weather() {
  const { locations, selected, selectedId, defaultId, add, update, select } = useSavedLocations();
  const { preferences, update: updatePreference } = usePreferences();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SavedLocation | null>(null);
  const unit = temperatureLabel(preferences.temperatureUnit);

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
            <Badge tone="warn" dot>
              Not connected
            </Badge>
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
                  <Badge tone="warn" dot>
                    Not connected
                  </Badge>
                }
              />
              <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3">
                <Metric label="Temperature" value={null} unit={unit} hint="Open-Meteo · Phase 3" />
                <Metric label="Feels like" value={null} unit={unit} hint="Open-Meteo · Phase 3" />
                <Metric label="Humidity" value={null} unit="%" hint="Open-Meteo · Phase 3" />
                <Metric label="Wind" value={null} unit="km/h" hint="Open-Meteo · Phase 3" />
                <Metric label="Precipitation" value={null} unit="mm" hint="Open-Meteo · Phase 3" />
                <Metric label="Condition" value={null} hint="WMO weather code" />
              </div>
              <CardFooter>
                <SourceMeta provider="Open-Meteo" fetchedAt={null} note="15 min cache" />
                <span className="text-[10.5px] text-dim">Values appear only after a successful fetch</span>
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
                  { icon: Sunrise, label: 'Sunrise', value: '—' },
                  { icon: Sunset, label: 'Sunset', value: '—' },
                  { icon: Droplets, label: 'Daylight', value: '—' },
                  { icon: Wind, label: 'Timezone', value: 'from source' },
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
                <SourceMeta provider="Open-Meteo" fetchedAt={null} />
                <span className="text-[10.5px] text-dim">Weather data by Open-Meteo.com</span>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartFrame
              title="Next 24 hours"
              subtitle={`Hourly temperature (${unit}) and precipitation probability`}
              state="not_configured"
              provider="Open-Meteo"
              height={230}
            />
            <ChartFrame
              title="Seven-day outlook"
              subtitle="Daily maximum and minimum, with precipitation"
              state="not_configured"
              provider="Open-Meteo"
              height={230}
            />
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
              <NotConnectedState provider="Open-Meteo" feature="Daily forecast" compact />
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
