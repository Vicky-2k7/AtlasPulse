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
  status: 'verified' | 'needs key' | 'degraded';
  note: string;
  link: string;
}

const PROVIDERS: ProviderRow[] = [
  {
    provider: 'Open-Meteo',
    purpose: 'Weather and air quality',
    auth: 'No key',
    limit: '10k/day · non-commercial',
    status: 'verified',
    note: 'Forecast endpoint answered 200 on 2026-12-13',
    link: 'https://open-meteo.com/',
  },
  {
    provider: 'GDELT',
    purpose: 'Global news discovery',
    auth: 'No key',
    limit: '1 request / 5 s',
    status: 'degraded',
    note: 'Article list answered 429; context feed answered 200',
    link: 'https://www.gdeltproject.org/',
  },
  {
    provider: 'Frankfurter',
    purpose: 'Daily reference rates',
    auth: 'No key',
    limit: 'Not published',
    status: 'verified',
    note: 'Rates, single rate and history answered 200',
    link: 'https://frankfurter.dev/',
  },
  {
    provider: 'USGS',
    purpose: 'Earthquake catalogue',
    auth: 'No key',
    limit: 'Query caps apply',
    status: 'verified',
    note: 'GeoJSON query answered 200',
    link: 'https://earthquake.usgs.gov/fdsnws/event/1/',
  },
  {
    provider: 'REST Countries',
    purpose: 'Country profiles',
    auth: 'Key required',
    limit: '1,000 requests / month',
    status: 'needs key',
    note: 'v3.1 retired; v5 requires a bearer key',
    link: 'https://restcountries.com/',
  },
  {
    provider: 'NASA',
    purpose: 'Astronomy picture of the day',
    auth: 'No key for APOD feed',
    limit: '1,000/hour with key',
    status: 'verified',
    note: 'WordPress APOD feed answered 200; legacy endpoint returned 503',
    link: 'https://api.nasa.gov/',
  },
  {
    provider: 'OpenAQ',
    purpose: 'Air-quality measurements',
    auth: 'Key required',
    limit: '60/min · 2,000/hour',
    status: 'needs key',
    note: 'Answered 401 without a key, as documented',
    link: 'https://openaq.org/',
  },
  {
    provider: 'OpenStreetMap · Nominatim',
    purpose: 'Map tiles and geocoding',
    auth: 'No key',
    limit: '1 request / second (geocoding)',
    status: 'verified',
    note: 'Nominatim answered 200 with a User-Agent and Referer',
    link: 'https://www.openstreetmap.org/copyright',
  },
];

const statusTone = {
  verified: 'ok',
  'needs key': 'warn',
  degraded: 'danger',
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
  { key: 'limit', header: 'Limit', render: (row) => <span className="ap-numeric text-[10.5px]">{row.limit}</span> },
  {
    key: 'status',
    header: 'Check, 2026-12-13',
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
        description="A single surface for verified public data. This page registers every provider, its limits, its licence and the result of the last check, so you can judge the data for yourself."
        meta={
          <>
            <Badge tone="neutral">v0.3.0 · Phase 1</Badge>
            <Badge tone="accent">8 providers planned</Badge>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: 'Data honesty',
            body: 'A missing source is shown as missing. There is no sample data anywhere in the product surface.',
          },
          {
            icon: CircleCheck,
            title: 'Verified, not assumed',
            body: 'Every provider was called with curl before it entered the plan. Results are dated on this page.',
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
        description="Live state is shown in the app as providers are connected in Phase 3."
      >
        <Card className="overflow-hidden">
          <CardHeader title="Sources" subtitle="Auth, limits and last check" />
          <DataTable columns={columns} rows={PROVIDERS} rowKey={(row) => row.provider} caption="Provider register" />
        </Card>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Attribution and licences">
          <Card className="divide-y divide-line">
            {[
              ['Open-Meteo', 'Weather data by Open-Meteo.com · CC BY 4.0'],
              ['OpenStreetMap', '© OpenStreetMap contributors · ODbL 1.0'],
              ['USGS', 'Public domain, US Government'],
              ['NASA', 'NASA media, credited per entry'],
              ['GDELT', 'Articles remain the property of their publishers'],
              ['Frankfurter', 'Rates sourced from the European Central Bank'],
              ['REST Countries', 'Open data, attribution requested'],
              ['OpenAQ', 'Open data from public monitoring networks'],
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
              ['Phase 1', 'Frontend foundation · current', 'ok'],
              ['Phase 2', 'Backend, database, accounts', 'pending'],
              ['Phase 3', 'Provider integrations', 'pending'],
              ['Phase 4', 'AI intelligence', 'pending'],
              ['Phase 5', 'Personalisation', 'pending'],
              ['Phase 6', 'Security and testing', 'pending'],
              ['Phase 7', 'Deployment', 'pending'],
            ].map(([phase, label, state]) => (
              <div key={phase} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div>
                  <div className="text-[11.5px] text-ink">{phase}</div>
                  <div className="text-[10.5px] text-dim">{label}</div>
                </div>
                <Badge tone={state === 'ok' ? 'accent' : 'neutral'} dot={state === 'ok'}>
                  {state === 'ok' ? 'In progress' : 'Queued'}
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
            'No provider is connected; panels show explicit not-connected states.',
            'Accounts and server storage do not exist yet.',
            'Saved places and preferences are stored only in this browser.',
            'The AI assistant cannot answer.',
            'Country data is empty until the v5 key is supplied.',
            'Map overlays for earthquakes, weather and air quality are disabled.',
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
