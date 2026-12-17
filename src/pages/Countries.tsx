import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe2, Info, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Input, Select } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, NotConnectedState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { DEMO_COUNTRIES, type DemoCountry } from '@/features/demo/demoData';
import { usePreferences } from '@/features/preferences/usePreferences';
import { formatNumber } from '@/lib/format';

const PROFILE_FIELDS = [
  'Common and official name',
  'Flag and ISO codes',
  'Capital and region',
  'Population and area',
  'Languages and currencies',
  'Borders and time zones',
] as const;

const COMPARISON_COLUMNS: readonly Column<DemoCountry>[] = [
  { key: 'name', header: 'Country', render: (row) => `${row.flag} ${row.name}` },
  { key: 'capital', header: 'Capital', render: (row) => row.capital },
  { key: 'region', header: 'Region', render: (row) => row.region },
  { key: 'population', header: 'Population', render: (row) => formatNumber(row.population, 0), align: 'right', mono: true },
  { key: 'area', header: 'Area (km²)', render: (row) => formatNumber(row.area, 0), align: 'right', mono: true },
];

export function Countries() {
  const { preferences } = usePreferences();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('all');
  const [selectedCode, setSelectedCode] = useState('IN');

  const regions = useMemo(() => [...new Set(DEMO_COUNTRIES.map((country) => country.region))].sort(), []);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return DEMO_COUNTRIES.filter(
      (country) =>
        (region === 'all' || country.region === region) &&
        (!needle ||
          country.name.toLowerCase().includes(needle) ||
          country.capital.toLowerCase().includes(needle) ||
          country.cca2.toLowerCase() === needle ||
          country.cca3.toLowerCase() === needle ||
          country.languages.some((language) => language.toLowerCase().includes(needle))),
    );
  }, [query, region]);
  const selected =
    DEMO_COUNTRIES.find((country) => country.cca2 === selectedCode) ?? filtered[0] ?? DEMO_COUNTRIES[0] ?? null;

  if (!preferences.demoMode) {
    return (
      <Page className="space-y-5">
        <PageHeader
          eyebrow={
            <>
              <Globe2 className="size-3.5" aria-hidden />
              Explore · Countries
            </>
          }
          title="Country explorer"
          description="Country profiles will use REST Countries v5. The provider requires a server-side key; this page does not show an empty or invented country dataset while that integration is unconfigured."
          meta={
            <>
              <Badge tone="neutral">REST Countries v5</Badge>
              <Badge tone="warn" dot>Server key required</Badge>
              <span className="text-[10.5px] text-dim">v3.1 is retired; v5 credentials must stay on the server.</span>
            </>
          }
        />

        <div className="grid items-start gap-4 xl:grid-cols-[1fr_340px]">
          <Card className="overflow-hidden">
            <CardHeader title="Country dataset" subtitle="Search and profiles are unavailable until the secure provider route is configured." action={<Badge tone="warn">Not connected</Badge>} />
            <NotConnectedState provider="REST Countries v5" feature="Country search and profiles" phase="Server key required" />
            <div className="mx-4 mb-4 flex items-start gap-2 rounded-md border border-line bg-surface-2/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
              <Info className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
              <p>The REST Countries key is not present in this frontend. A server-side proxy must be configured before country search can run. Or turn on Demo mode in Settings to explore sample profiles.</p>
            </div>
            <CardFooter>
              <SourceMeta provider="REST Countries v5" fetchedAt={null} note="not configured" />
              <Link to="/about" className="inline-flex items-center gap-1 text-[10.5px] text-accent-strong hover:text-accent">
                Provider status <ArrowUpRight className="size-3" aria-hidden />
              </Link>
            </CardFooter>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader title="Country profile" subtitle="Fields shown when records are available" />
              <ul className="divide-y divide-line">
                {PROFILE_FIELDS.map((field) => (
                  <li key={field} className="flex items-center gap-2.5 px-4 py-2.5 text-[11.5px] text-muted">
                    <span className="size-1 rounded-full bg-accent" aria-hidden />
                    {field}
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHeader title="Comparison" subtitle="Requires country records" />
              <div className="space-y-3 p-4">
                <p className="text-[11px] leading-relaxed text-muted">Compare population, area, region, languages, currencies, borders and time zones after the country source is configured.</p>
                <Badge tone="warn">Waiting for secure provider setup</Badge>
              </div>
            </Card>
          </div>
        </div>
      </Page>
    );
  }

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Globe2 className="size-3.5" aria-hidden />
            Explore · Countries
          </>
        }
        title="Country explorer"
        description="Search sample country profiles by name, capital, ISO code or language. These records come from the built-in AtlasPulse demo dataset, not the live REST Countries service."
        meta={
          <>
            <Badge tone="neutral">REST Countries v5</Badge>
            <Badge tone="accent" dot>Demo dataset</Badge>
            <Badge tone="neutral">{DEMO_COUNTRIES.length} sample profiles</Badge>
            <span className="text-[10.5px] text-dim">Live profiles need a server key. Demo data is labelled throughout.</span>
          </>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader
              title="Country dataset"
              subtitle="Name, capital, ISO code or language"
              action={<Badge tone={filtered.length > 0 ? 'ok' : 'warn'}>{filtered.length} match{filtered.length === 1 ? '' : 'es'}</Badge>}
            />
            <div className="flex flex-col gap-2 border-b border-line p-3.5 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="country-search" className="mb-1.5 block text-[11.5px] font-medium text-muted">
                  Search countries
                </label>
                <div className="relative">
                  <Input
                    id="country-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="e.g. India, Tokyo, IN, Japanese"
                    className="pl-8"
                    autoComplete="off"
                  />
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-dim" aria-hidden />
                </div>
              </div>
              <div className="w-full sm:w-[170px]">
                <label htmlFor="country-region" className="mb-1.5 block text-[11.5px] font-medium text-muted">
                  Region
                </label>
                <Select id="country-region" value={region} onChange={(event) => setRegion(event.target.value)}>
                  <option value="all">All regions</option>
                  {regions.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </Select>
              </div>
            </div>
            {filtered.length === 0 ? (
              <EmptyState
                icon={<Search className="size-[18px]" aria-hidden />}
                title="No country matches these filters"
                description="Try a broader name, another language or all regions."
                action={
                  <button
                    type="button"
                    onClick={() => { setQuery(''); setRegion('all'); }}
                    className="rounded-md border border-line bg-surface-2 px-3 py-1.5 text-[11.5px] text-muted hover:text-ink"
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {filtered.map((country) => {
                  const active = country.cca2 === selected?.cca2;
                  return (
                    <li key={country.cca2}>
                      <button
                        type="button"
                        onClick={() => setSelectedCode(country.cca2)}
                        aria-pressed={active}
                        className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2/60 ${active ? 'bg-accent-soft/50' : ''}`}
                      >
                        <span className="text-[18px] leading-none" aria-hidden>{country.flag}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-medium text-ink">{country.name}</span>
                          <span className="mt-0.5 block truncate text-[10.5px] text-dim">{country.capital} · {country.region} · {country.cca2}</span>
                        </span>
                        {active ? <Badge tone="accent">Selected</Badge> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <CardFooter>
              <SourceMeta provider="AtlasPulse demo dataset" fetchedAt={null} demo showIcon={false} note="built-in sample profiles" />
            </CardFooter>
          </Card>

          <Card>
            <CardHeader title="Comparison" subtitle="Sample profiles in the current filter" />
            <div className="p-4">
              {filtered.length > 0 ? (
                <DataTable
                  columns={COMPARISON_COLUMNS}
                  rows={filtered}
                  rowKey={(row) => row.cca3}
                  caption="Country comparison from the demo dataset"
                />
              ) : (
                <EmptyState title="No rows to compare" description="Clear the filters to compare sample country profiles." />
              )}
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          {selected ? (
            <Card>
              <CardHeader
                title={`${selected.flag} ${selected.name}`}
                subtitle={selected.officialName}
                action={<Badge tone="accent" dot>Demo profile</Badge>}
              />
              <div className="grid gap-px bg-line sm:grid-cols-2">
                {[
                  ['Capital', selected.capital],
                  ['Region', `${selected.region} · ${selected.subregion}`],
                  ['Population', formatNumber(selected.population, 0)],
                  ['Area', `${formatNumber(selected.area, 0)} km²`],
                  ['ISO codes', `${selected.cca2} / ${selected.cca3}`],
                  ['Languages', selected.languages.join(', ')],
                  ['Currencies', selected.currencies.join(', ')],
                  ['Borders', selected.borders.length ? selected.borders.join(', ') : 'None (island or no land border)'],
                  ['Time zones', selected.timezones.join(', ')],
                ].map(([label, value]) => (
                  <div key={label} className="bg-surface px-4 py-3">
                    <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{label}</div>
                    <div className="mt-1 text-[11.5px] leading-snug text-ink">{value}</div>
                  </div>
                ))}
              </div>
              <CardFooter>
                <SourceMeta provider="AtlasPulse demo dataset" fetchedAt={null} demo showIcon={false} />
              </CardFooter>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="About this dataset" icon={<Info className="size-[15px]" aria-hidden />} />
            <div className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
              <p>These sample profiles exist only for offline demonstration. They are not a live REST Countries v5 response.</p>
              <p>Population and area values are rounded sample figures and may not match current official estimates.</p>
              <p>Turn off Demo mode in Settings to return to the live-provider setup state.</p>
              <Link to="/settings" className="inline-flex items-center gap-1 text-[11px] text-accent-strong hover:text-accent">
                Open settings <ArrowUpRight className="size-3" aria-hidden />
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </Page>
  );
}
