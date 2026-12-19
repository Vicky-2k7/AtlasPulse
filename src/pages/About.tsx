import { Link } from 'react-router-dom';
import { CircleCheck, CircleSlash, ExternalLink, Info, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Page, PageHeader, Section } from '@/components/ui/Page';
import { buttonClasses } from '@/components/ui/Button';

interface ProviderRow {
  provider: string;
  purpose: string;
  auth: string;
  limit: string;
  status: 'connected' | 'requires key';
  note: string;
  link: string;
}

const PROVIDERS: ProviderRow[] = [
  {
    provider: 'Open-Meteo',
    purpose: 'Weather, air quality and place search',
    auth: 'No key',
    limit: 'Free tier is non-commercial',
    status: 'connected',
    note: 'Forecast, modeled CAMS air quality and explicit place search are implemented',
    link: 'https://open-meteo.com/',
  },
  {
    provider: 'GDELT',
    purpose: 'Global news discovery',
    auth: 'No key',
    limit: '5 s spacing per tab',
    status: 'connected',
    note: 'Context feed search is implemented; availability varies',
    link: 'https://www.gdeltproject.org/',
  },
  {
    provider: 'Frankfurter',
    purpose: 'Daily reference rates',
    auth: 'No key',
    limit: 'Daily reference data',
    status: 'connected',
    note: 'Rates are blended across official sources; contributing keys are available in the data',
    link: 'https://frankfurter.dev/',
  },
  {
    provider: 'USGS',
    purpose: 'Earthquake catalogue',
    auth: 'No key',
    limit: 'Up to 500 records/request',
    status: 'connected',
    note: 'Validated catalogue, event filters and map layer are implemented',
    link: 'https://earthquake.usgs.gov/fdsnws/event/1/',
  },
  {
    provider: 'REST Countries',
    purpose: 'Country profiles',
    auth: 'No key for dataset',
    limit: 'Public dataset snapshot, 24 h cache',
    status: 'connected',
    note: 'Live dataset via jsDelivr; an optional v5 key can override through a server route',
    link: 'https://restcountries.com/',
  },
  {
    provider: 'NASA',
    purpose: 'Astronomy picture of the day',
    auth: 'No key for APOD feed',
    limit: 'APOD WordPress feed needs no key',
    status: 'connected',
    note: 'Date lookup is implemented; entry credit and official link are shown',
    link: 'https://science.nasa.gov/solar-system/what-is-apod/',
  },
  {
    provider: 'OpenAQ',
    purpose: 'Ground-station measurements (optional)',
    auth: 'Key required',
    limit: 'Server credential required',
    status: 'requires key',
    note: 'Optional station readings; modeled CAMS estimates load without a key. Coverage and licences vary',
    link: 'https://openaq.org/',
  },
  {
    provider: 'OpenStreetMap',
    purpose: 'Map tiles',
    auth: 'No key',
    limit: 'Public tile policy applies',
    status: 'connected',
    note: 'Tile attribution is visible; use a suitable provider for production',
    link: 'https://www.openstreetmap.org/copyright',
  },
  {
    provider: 'Open-Meteo geocoding',
    purpose: 'City and place-name lookup',
    auth: 'No key',
    limit: 'Cached for 24 h',
    status: 'connected',
    note: 'Called only after explicit place search; results are selected before saving',
    link: 'https://open-meteo.com/en/docs/geocoding-api',
  },
];

const statusTone = {
  connected: 'ok',
  'requires key': 'warn',
} as const;

const columns: Column<ProviderRow>[] = [
  {
    key: 'provider',
    header: 'Provider',
    render: (row) => (
      <a
        href={row.link}
        target="_blank"
        rel="noreferrer noopener"
        className="inline-flex items-center gap-1 text-ink hover:text-accent"
      >
        {row.provider}
        <ExternalLink className="size-2.5" aria-hidden />
      </a>
    ),
  },
  { key: 'purpose', header: 'Purpose', render: (row) => row.purpose },
  { key: 'auth', header: 'Auth', render: (row) => row.auth },
  { key: 'limit', header: 'Usage / requirement', render: (row) => <span className="text-[10.5px]">{row.limit}</span> },
  {
    key: 'status',
    header: 'Integration state',
    render: (row) => (
      <div className="flex max-w-[240px] flex-col items-start gap-1">
        <Badge tone={statusTone[row.status]} dot>
          {row.status}
        </Badge>
        <span className="text-[10px] leading-snug text-dim">{row.note}</span>
      </div>
    ),
  },
];

export function About() {
  return (
    <Page className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <Info className="size-3.5" aria-hidden />
            About
          </>
        }
        title="About AtlasPulse and its sources"
      description="A single surface for public data. This register shows each integration's setup state and important source notes; it is not a live provider-health monitor or a legal clearance."
        meta={
          <>
        <Badge tone="neutral">v0.3.0 · Local prototype</Badge>
            <Badge tone="accent">7 public feeds integrated</Badge>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: 'Data honesty',
            body: 'A missing source is shown as missing. Sample values appear only in the labelled developer gallery.',
          },
          {
            icon: CircleCheck,
            title: 'Validated, not assumed',
            body: 'Connected sources are checked at runtime. This static integration register does not promise live provider uptime.',
          },
          {
            icon: CircleSlash,
            title: 'Graceful degradation',
            body: 'One provider failing removes one panel. The rest of the platform keeps working.',
          },
        ].map((item) => (
          <Card key={item.title} className="p-4">
            <item.icon className="size-4 text-accent" aria-hidden />
            <h2 className="mt-3 text-[13px] font-medium text-ink">{item.title}</h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
          </Card>
        ))}
      </div>

      <Section
        title="Provider register"
        description="Dated provider probes confirm endpoint behavior, not current uptime. Each data page shows its own live response state and freshness."
      >
        <Card className="overflow-hidden">
          <CardHeader title="Sources" subtitle="Authentication, integration state and usage notes" />
          <DataTable columns={columns} rows={PROVIDERS} rowKey={(row) => row.provider} caption="Provider register" />
        </Card>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Attribution and licences">
          <Card className="divide-y divide-line">
            {[
              ['Open-Meteo', 'Weather data by Open-Meteo.com · attribution required; free tier is non-commercial'],
              ['OpenStreetMap', '© OpenStreetMap contributors · ODbL 1.0'],
              ['USGS', 'Most USGS-authored material is public domain; third-party content may differ'],
              ['NASA', 'Credits and rights vary by APOD entry'],
              ['GDELT', 'Articles remain the property of their publishers'],
              ['Frankfurter', 'Daily blended official-source rates; underlying sources keep their own reuse terms'],
              ['REST Countries', 'Public dataset snapshot (countriesV3.1.json) · ODbL 1.0'],
              ['OpenAQ', 'Optional station source; datasets carry their own licences and attribution requirements'],
            ].map(([name, credit]) => (
              <div key={name} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <span className="text-[11.5px] text-ink">{name}</span>
                <span className="text-[10.5px] text-dim">{credit}</span>
              </div>
            ))}
          </Card>
        </Section>

        <Section title="Build and roadmap">
          <Card className="divide-y divide-line">
            {[
              ['Frontend foundation', 'Routes, shell, local preferences', 'ok'],
              ['Public data feeds', 'Weather, air quality, countries, news, rates, earthquakes, NASA', 'ok'],
              ['Place search and map layer', 'Open-Meteo geocoding and USGS overlay', 'ok'],
              ['Optional credentialed feeds', 'OpenAQ station key and live assistant model', 'pending'],
              ['Assistant and accounts', 'Secure model and identity services', 'pending'],
              ['Release readiness', 'Provider terms, testing and deployment setup', 'pending'],
            ].map(([phase, label, state]) => (
              <div key={phase} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div>
                  <div className="text-[11.5px] text-ink">{phase}</div>
                  <div className="text-[10.5px] text-dim">{label}</div>
                </div>
                <Badge tone={state === 'ok' ? 'accent' : 'neutral'} dot={state === 'ok'}>
                  {state === 'ok' ? 'Implemented' : 'Not configured'}
                </Badge>
              </div>
            ))}
          </Card>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/privacy" className={buttonClasses('secondary', 'sm')}>
              Privacy
            </Link>
            <Link to="/terms" className={buttonClasses('ghost', 'sm')}>
              Terms
            </Link>
            <Link to="/dev/states" className={buttonClasses('ghost', 'sm')}>
              State gallery
            </Link>
          </div>
        </Section>
      </div>

      <Card>
        <CardHeader title="Known limitations in this build" />
        <ul className="grid gap-2 p-4 text-[11.5px] leading-relaxed text-muted sm:grid-cols-2">
          {[
            'Public source requests run from the browser; no server proxy or account service is configured.',
            'OpenAQ ground-station measurements and the live assistant require secure server-side keys.',
            'Saved places and preferences are stored only in this browser.',
            'Modeled air-quality values are CAMS estimates, not ground-station measurements.',
            'Ground-station measurements are unavailable until OPENAQ_API_KEY is set on a server route.',
            'The map has a USGS earthquake layer; weather and air-quality overlays are not implemented.',
            'The product name and domain are not cleared for trademark use.',
            'Open-Meteo free tier is non-commercial only.',
          ].map((limitation) => (
            <li key={limitation} className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-line-strong" aria-hidden />
              {limitation}
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
