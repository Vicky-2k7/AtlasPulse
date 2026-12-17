import { Link } from 'react-router-dom';
import { Database, Monitor, Moon, SlidersHorizontal, Sun, Trash2, Wrench } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Page, PageHeader } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Tabs';
import { Switch } from '@/components/ui/Switch';
import { usePreferences } from '@/features/preferences/usePreferences';
import { useSavedLocations } from '@/features/saved/useSavedLocations';
import { useRecentSearches } from '@/features/search/useRecentSearches';
import { useTheme, type ThemeChoice } from '@/theme/ThemeProvider';
import { STORAGE_KEYS, removeKey } from '@/lib/storage';
import { useState } from 'react';

export function Settings() {
  const [confirmReset, setConfirmReset] = useState(false);
  const { theme, setTheme, resolved } = useTheme();
  const { preferences, update, reset } = usePreferences();
  const { locations } = useSavedLocations();
  const { recent, clear } = useRecentSearches();

  const resetLocalData = () => {
    Object.values(STORAGE_KEYS).forEach(removeKey);
    window.location.reload();
  };

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <SlidersHorizontal className="size-3.5" aria-hidden />
            Account · Settings
          </>
        }
        title="Settings"
        description="Appearance, units and local data. These settings are stored in this browser and apply immediately across every page."
        meta={
          <>
            <Badge tone="neutral">Theme: {theme === 'system' ? `system (${resolved})` : theme}</Badge>
            <Badge tone="accent">Saved locally</Badge>
          </>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Appearance" subtitle="Dark, light or follow the system" icon={<Monitor className="size-[15px]" aria-hidden />} />
          <div className="space-y-4 p-4">
            <Segmented<ThemeChoice>
              ariaLabel="Theme"
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'dark', label: 'Dark', icon: <Moon className="size-3.5" aria-hidden /> },
                { value: 'light', label: 'Light', icon: <Sun className="size-3.5" aria-hidden /> },
                { value: 'system', label: 'System', icon: <Monitor className="size-3.5" aria-hidden /> },
              ]}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border border-line bg-bg p-3">
                <div className="text-[9.5px] tracking-[0.1em] text-dim uppercase">Current surface</div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="size-4 rounded border border-line-strong bg-surface" />
                  <span className="size-4 rounded border border-accent/40 bg-accent-soft" />
                  <span className="size-4 rounded border border-line-strong bg-accent" />
                  <span className="ml-1 text-[10.5px] text-dim">{resolved}</span>
                </div>
              </div>
              <div className="rounded-md border border-line bg-elev p-3">
                <div className="text-[9.5px] tracking-[0.1em] text-dim uppercase">Contrast</div>
                <p className="mt-1.5 text-[11px] text-muted">Text meets AA on both themes.</p>
              </div>
            </div>
            <Switch
              checked={preferences.showPhaseBadges}
              onChange={(value) => update('showPhaseBadges', value)}
              label="Show widget status labels"
              description="Shows each personal dashboard widget’s live, local or setup status."
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Units" subtitle="Temperature and earthquake depth" />
          <div className="space-y-4 p-4">
            <div>
              <div className="mb-2 text-[11.5px] text-muted">Temperature</div>
              <Segmented
                ariaLabel="Temperature unit"
                value={preferences.temperatureUnit}
                onChange={(value) => update('temperatureUnit', value)}
                options={[
                  { value: 'celsius', label: 'Celsius (°C)' },
                  { value: 'fahrenheit', label: 'Fahrenheit (°F)' },
                ]}
              />
            </div>
            <div>
              <div className="mb-2 text-[11.5px] text-muted">Distance</div>
              <Segmented
                ariaLabel="Distance unit"
                value={preferences.distanceUnit}
                onChange={(value) => update('distanceUnit', value)}
                options={[
                  { value: 'km', label: 'Kilometres' },
                  { value: 'mi', label: 'Miles' },
                ]}
              />
            </div>
            <Switch
              checked={preferences.reducedData}
              onChange={(value) => update('reducedData', value)}
              label="Reduce animated detail"
              description="Turns off shimmer and short transitions throughout the app."
            />
            <Button variant="ghost" size="sm" onClick={reset}>
              Reset to defaults
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Data mode" subtitle="Live feeds or offline demo data" />
          <div className="space-y-3 p-4">
            <Switch
              checked={preferences.demoMode}
              onChange={(value) => update('demoMode', value)}
              label="Offline demo mode"
              description="Use the built-in sample dataset for every page. No external API is called and all sample data is labelled."
            />
            <p className="text-[11px] leading-relaxed text-dim">
              Turn this on to demonstrate AtlasPulse without network access or API keys. Turn it off to use the live public providers again.
            </p>
            <Badge tone={preferences.demoMode ? 'accent' : 'ok'} dot>
              {preferences.demoMode ? 'Demo mode is on' : 'Live mode'}
            </Badge>
          </div>
        </Card>

        <Card>
          <CardHeader title="Local data" subtitle="Everything stored in this browser" icon={<Database className="size-[15px]" aria-hidden />} />
          <ul className="divide-y divide-line">
            {[
              { label: 'Saved locations', value: `${locations.length} places` },
              { label: 'Recent searches', value: `${recent.length} stored` },
              { label: 'Dashboard layout', value: 'Saved' },
              { label: 'Theme and units', value: 'Saved' },
            ].map((row) => (
              <li key={row.label} className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[12px] text-muted">{row.label}</span>
                <span className="ap-numeric text-[11px] text-dim">{row.value}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 border-t border-line p-4">
            <Button
              variant="secondary"
              size="sm"
              icon={<Trash2 className="size-3.5" aria-hidden />}
              onClick={() => {
                clear();
                removeKey(STORAGE_KEYS.recentSearches);
              }}
            >
              Clear search history
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmReset(true)}
            >
              Reset all local data
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Developer" subtitle="Component and state reference" icon={<Wrench className="size-[15px]" aria-hidden />} />
          <div className="space-y-3 p-4">
            <p className="text-[11.5px] leading-relaxed text-muted">
              A state gallery shows every panel state: loading, ready, empty, error and not connected. It uses
              labelled fixtures and is not part of the product surface.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/dev/states" className={buttonClasses('secondary', 'sm')}>
                Open state gallery
              </Link>
              <Link to="/about" className={buttonClasses('ghost', 'sm')}>
                Provider register
              </Link>
            </div>
            <div className="rounded border border-line bg-surface-2/60 px-3 py-2 text-[10.5px] text-dim">
              Build: v0.3.0 · Provider preview · React 19 · Vite 8 · Tailwind 4
            </div>
          </div>
        </Card>
      </div>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all local data?"
        description="This clears saved locations, search history, dashboard layout, theme and preferences from this browser. This action cannot be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
            <Button variant="danger" onClick={resetLocalData}>Reset local data</Button>
          </>
        }
      >
        <p className="text-[11.5px] leading-relaxed text-muted">Your browser will reload with the default settings after the stored data is cleared.</p>
      </Dialog>
    </Page>
  );
}
