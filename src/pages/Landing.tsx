import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleSlash,
  Compass,
  Layers,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { cn } from '@/lib/cn';

const SOURCES = [
  { name: 'Open-Meteo', role: 'Weather, air quality and place search', state: 'Implemented' },
  { name: 'GDELT Context', role: 'News discovery', state: 'Implemented' },
  { name: 'Frankfurter', role: 'Reference rates', state: 'Implemented' },
  { name: 'USGS', role: 'Earthquakes', state: 'Implemented' },
  { name: 'REST Countries', role: 'Country profiles', state: 'Live dataset' },
  { name: 'NASA APOD', role: 'Space', state: 'Implemented' },
  { name: 'OpenAQ', role: 'Optional station readings', state: 'Server key optional' },
  { name: 'OpenStreetMap', role: 'Map tiles', state: 'Implemented' },
] as const;

const PILLARS = [
  {
    icon: Compass,
    title: 'A single surface for a moving world',
    body: 'Weather, headlines, seismic events, rates and country facts share one frame, one type scale and one honesty rule: every panel names its provider.',
  },
  {
    icon: Layers,
    title: 'Built around the next question',
    body: 'Read the headline, open the country, check the forecast, compare the rate. The navigation follows the way you think, not the way the APIs are organised.',
  },
  {
    icon: ShieldCheck,
    title: 'No invented data, ever',
    body: 'If a source is unreachable or not configured, the panel says so. There are no sample numbers, no placeholder headlines, no decorative charts.',
  },
] as const;

const LANDING_LINKS = [
  { href: '#platform', label: 'Platform' },
  { href: '#sources', label: 'Sources' },
  { href: '#standard', label: 'Data standard' },
] as const;

export function Landing() {
  const { resolved, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/55 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="AtlasPulse home" className="rounded">
            <Logo size={32} />
          </Link>
          <nav className="hidden items-center gap-6 text-[12px] text-muted md:flex" aria-label="Landing">
            <a href="#platform" className="transition-colors hover:text-ink">
              Platform
            </a>
            <a href="#sources" className="transition-colors hover:text-ink">
              Sources
            </a>
            <a href="#standard" className="transition-colors hover:text-ink">
              Data standard
            </a>
            <Link to="/about" className="transition-colors hover:text-ink">
              About
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={toggle}
            >
              {resolved === 'dark' ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
            </Button>
            <Link to="/dashboard" className={buttonClasses('primary', 'md', 'hidden sm:inline-flex')}>
              Open dashboard
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
            </Button>
          </div>
        </div>

        {menuOpen ? (
          <nav className="border-t border-line px-4 py-3 md:hidden" aria-label="Landing mobile">
            <ul className="space-y-1">
              {LANDING_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded px-2 py-2 text-[13px] text-muted hover:bg-surface-2 hover:text-ink"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to="/about"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded px-2 py-2 text-[13px] text-muted hover:bg-surface-2 hover:text-ink"
                >
                  About
                </Link>
              </li>
              <li className="pt-1">
                <Link to="/dashboard" className={buttonClasses('primary', 'md', 'w-full')}>
                  Open dashboard
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </li>
            </ul>
          </nav>
        ) : null}
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div className="ap-grid-bg absolute inset-0 opacity-70" aria-hidden />
          <div className="ap-radial-glow absolute inset-0" aria-hidden />
          <div className="relative mx-auto grid max-w-[1200px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-24">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent" dot>
                  Local prototype · public providers wired
                </Badge>
                <Badge tone="neutral">Provider status is visible per page</Badge>
              </div>
              <h1 className="mt-5 text-[38px] leading-[1.02] font-semibold tracking-[-0.035em] text-ink sm:text-[52px] lg:text-[58px]">
                One world.
                <br />
                One <span className="text-accent">signal</span>.
              </h1>
              <p className="mt-5 max-w-[52ch] text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
                AtlasPulse is a global intelligence surface for verified public data: weather, world news,
                reference rates, seismic events, air quality, countries and space. Each number carries its
                provider and the time it arrived.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/dashboard" className={buttonClasses('primary', 'lg')}>
                  Explore the platform
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link to="/about" className={buttonClasses('secondary', 'lg')}>
                  See the source list
                </Link>
              </div>
              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-5">
                <div>
                  <dt className="text-[10px] tracking-[0.12em] text-dim uppercase">Sources</dt>
                  <dd className="ap-numeric mt-1 text-[20px] text-ink">8</dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-[0.12em] text-dim uppercase">Routes built</dt>
                  <dd className="ap-numeric mt-1 text-[20px] text-ink">18</dd>
                </div>
                <div>
                  <dt className="text-[10px] tracking-[0.12em] text-dim uppercase">Sample data</dt>
                  <dd className="ap-numeric mt-1 text-[20px] text-accent-strong">0</dd>
                </div>
              </dl>
            </div>

            {/* Product frame: real chrome, honest empty states */}
            <div className="relative">
              <div className="ap-glass overflow-hidden rounded-xl border border-line-strong shadow-[0_40px_120px_-60px_rgb(0_0_0_/_0.9)]">
                <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-danger/60" aria-hidden />
                    <span className="size-2 rounded-full bg-warn/60" aria-hidden />
                    <span className="size-2 rounded-full bg-ok/60" aria-hidden />
                    <span className="ml-2 text-[10.5px] tracking-[0.08em] text-dim uppercase">Global overview</span>
                  </div>
                  <Badge tone="warn" dot>
                    Awaiting sources
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-px bg-line">
                  {[
                    { label: 'UTC date', value: new Date().toISOString().slice(0, 10), sub: 'from your device' },
                    { label: 'Weather', value: '—', sub: 'Open-Meteo · choose a saved place' },
                    { label: 'Earthquakes 24h', value: '—', sub: 'USGS · live on dashboard' },
                    { label: 'Reference rate', value: '—', sub: 'Frankfurter · daily reference data' },
                  ].map((cell) => (
                    <div key={cell.label} className="bg-surface-2/30 p-4">
                      <div className="text-[9.5px] tracking-[0.1em] text-dim uppercase">{cell.label}</div>
                      <div className={cn('ap-numeric mt-2 text-[20px]', cell.value === '—' ? 'text-dim' : 'text-ink')}>
                        {cell.value}
                      </div>
                      <div className="mt-2 text-[10px] text-dim">{cell.sub}</div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-line p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] tracking-[0.08em] text-dim uppercase">World map</span>
                    <span className="text-[10px] text-dim">OpenStreetMap tiles</span>
                  </div>
                  <div className="mt-2.5 flex h-[86px] items-center justify-center rounded-md border border-dashed border-line-strong bg-surface">
                    <div className="flex items-center gap-2 text-[11px] text-dim">
                      <CircleSlash className="size-3.5" aria-hidden />
                      Map renders in the Map workspace
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -right-3 -bottom-3 hidden rounded-md border border-accent/30 bg-accent-soft px-3 py-2 text-[10.5px] text-accent-strong backdrop-blur sm:block">
                Every panel names its source
              </div>
            </div>
          </div>
        </section>

        {/* Pillars */}
        <section id="platform" className="border-b border-line">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <div className="text-[10px] tracking-[0.16em] text-dim uppercase">The platform</div>
                <h2 className="mt-2 max-w-xl text-[24px] font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
                  Designed like a terminal. Written like a briefing.
                </h2>
              </div>
              <p className="max-w-sm text-[12px] leading-relaxed text-dim">
                Dense where it matters, quiet everywhere else. Type, spacing and colour do the same job on all
                eighteen routes.
              </p>
            </div>
            <div className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
              {PILLARS.map((pillar) => (
                <div key={pillar.title} className="bg-surface-2/25 p-6">
                  <div className="flex size-9 items-center justify-center rounded-md border border-line bg-elev text-accent">
                    <pillar.icon className="size-4" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-[14px] font-medium text-ink">{pillar.title}</h3>
                  <p className="mt-2 text-[12px] leading-relaxed text-muted">{pillar.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sources */}
        <section id="sources" className="border-b border-line">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <div className="text-[10px] tracking-[0.16em] text-dim uppercase">Sources</div>
                <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
                  Eight providers. Named, dated, attributable.
                </h2>
              </div>
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-[12px] text-accent-strong hover:text-accent"
              >
                Read the source register
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <ul className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {SOURCES.map((source) => (
                <li key={source.name} className="bg-surface-2/25 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[12.5px] font-medium text-ink">{source.name}</div>
                      <div className="mt-0.5 text-[11px] text-dim">{source.role}</div>
                    </div>
                    <Badge tone="neutral">{source.state}</Badge>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 max-w-2xl text-[11px] leading-relaxed text-dim">
              “Implemented” means the public-source adapter and page are wired; it does not promise current uptime.
              Live fetch status, timestamps and failures appear on each data page. Country profiles and modeled air
              quality are public live data; OpenAQ ground stations and the live assistant stay explicit setup states.
            </p>
          </div>
        </section>

        {/* Standard */}
        <section id="standard" className="border-b border-line">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
            <div>
              <div className="text-[10px] tracking-[0.16em] text-dim uppercase">Data standard</div>
              <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
                We would rather show nothing than show something false.
              </h2>
              <p className="mt-4 max-w-[52ch] text-[12.5px] leading-relaxed text-muted">
                A dashboard that invents a temperature is worse than one that admits it has none. That rule
                shapes the whole interface: explicit states, visible timestamps, no silent fallbacks.
              </p>
              <ul className="mt-6 space-y-2.5">
                {[
                  'Every panel shows provider, fetch time and freshness.',
                  'Stale data is labelled as stale, never presented as current.',
                  'Failed requests show an error with a retry, not a cached guess.',
                  'No mock headlines, no sample series, no placeholder statistics.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2 text-[12px] text-muted">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-line bg-surface p-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-[11px] tracking-[0.1em] text-dim uppercase">Panel anatomy</span>
                <Badge tone="neutral" dot>Example panel</Badge>
              </div>
              <div className="space-y-4 pt-4">
                <div>
                  <div className="text-[12.5px] font-medium text-ink">Current conditions</div>
                  <div className="mt-1 text-[11px] text-dim">Weather · Open-Meteo</div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {['Temperature', 'Wind', 'Humidity'].map((metric) => (
                    <div key={metric} className="rounded border border-line bg-elev p-3">
                      <div className="text-[9.5px] tracking-[0.08em] text-dim uppercase">{metric}</div>
                      <div className="ap-numeric mt-1.5 text-[17px] text-dim">—</div>
                    </div>
                  ))}
                </div>
                <div className="rounded border border-dashed border-line-strong bg-elev/60 px-3 py-2.5 text-[11px] text-dim">
                  Live conditions appear in Weather and on the dashboard when a saved coordinate is selected.
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3 text-[10px] text-dim">
                  <span>Open-Meteo</span>
                  <span>not fetched yet</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Roadmap */}
        <section>
          <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
            <div className="flex flex-col gap-6 rounded-lg border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <div className="text-[10px] tracking-[0.16em] text-dim uppercase">Current build</div>
                <h2 className="mt-2 text-[20px] font-semibold text-ink">
                  Public feeds are wired; optional credentialed services remain explicit setup states.
                </h2>
                <p className="mt-2 max-w-[60ch] text-[12px] leading-relaxed text-muted">
                  Weather, air quality, country profiles, news, reference rates, earthquakes and NASA APOD use public
                  providers. Optional OpenAQ ground stations and the live assistant need server-side credentials;
                  accounts are not configured.
                </p>
              </div>
              <Link to="/dashboard" className={buttonClasses('primary', 'lg', 'shrink-0')}>
                Start exploring
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo size={26} />
          <div className="flex flex-wrap items-center gap-5 text-[11px] text-dim">
            <Link to="/privacy" className="hover:text-muted">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-muted">
              Terms
            </Link>
            <Link to="/about" className="hover:text-muted">
              Sources
            </Link>
            <span className="ap-numeric">© {new Date().getFullYear()} AtlasPulse</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
