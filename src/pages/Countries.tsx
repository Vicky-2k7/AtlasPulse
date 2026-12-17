import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe2, Info, MapPin, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Input, Select } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { getCountries, type CountryRecord } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { usePreferences } from '@/features/preferences/usePreferences';
import { coordsLabel, DASH, formatNumber } from '@/lib/format';

const COMPARISON_COLUMNS: readonly Column<CountryRecord>[] = [
  { key: 'name', header: 'Country', render: (row) => `${row.flag} ${row.name}` },
  { key: 'capital', header: 'Capital', render: (row) => row.capital.join(', ') || DASH },
  { key: 'region', header: 'Region', render: (row) => row.region },
  { key: 'population', header: 'Population', render: (row) => formatNumber(row.population, 0), align: 'right', mono: true },
  { key: 'area', header: 'Area (km²)', render: (row) => formatNumber(row.area, 0), align: 'right', mono: true },
];

const LIVE_PROVIDER = 'REST Countries dataset (countriesV3.1.json snapshot) · ODbL 1.0 via jsDelivr';

export function Countries() {
  const { preferences } = usePreferences();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('all');
  const [selectedCode, setSelectedCode] = useState('IN');
  const countries = useProviderData('countries:all', (signal) => getCountries(signal));
  const all = useMemo(() => countries.data ?? [], [countries.data]);

  const regions = useMemo(
    () => [...new Set(all.map((country) => country.region))].sort((left, right) => left.localeCompare(right)),
    [all],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return all.filter(
      (country) =>
        (region === 'all' || country.region === region) &&
        (!needle ||
          country.name.toLowerCase().includes(needle) ||
          country.officialName.toLowerCase().includes(needle) ||
          country.cca2.toLowerCase() === needle ||
          country.cca3.toLowerCase() === needle ||
          country.capital.some((capital) => capital.toLowerCase().includes(needle)) ||
          country.languages.some((language) => language.toLowerCase().includes(needle)) ||
          country.currencies.some((currency) => currency.toLowerCase().includes(needle))),
    );
  }, [all, query, region]);

  const selected =
    all.find((country) => country.cca2 === selectedCode) ?? filtered[0] ?? all[0] ?? null;
  const stale = countries.stale;
  const providerLabel = countries.demo ? 'AtlasPulse demo dataset' : LIVE_PROVIDER;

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
        description="Search country profiles by name, capital, ISO code, language or currency. Profiles include flag, population, area, region, languages, currencies, timezones, calling codes, borders and coordinates."
        meta={
          <>
            <Badge tone="neutral">{countries.demo ? 'Demo dataset' : 'REST Countries data'}</Badge>
            <Badge tone={countries.status === 'error' ? 'danger' : countries.demo ? 'accent' : stale ? 'warn' : 'ok'} dot>
              {countries.status === 'error' ? 'Source error' : countries.demo ? 'Demo dataset' : stale ? 'Stale data' : 'Live dataset'}
            </Badge>
            <Badge tone="neutral">{all.length} profiles</Badge>
            <span className="text-[10.5px] text-dim">
              {countries.demo
                ? 'Sample profiles, clearly labelled. Turn off Demo mode for live data.'
                : 'Public dataset · no API key needed for this view'}
            </span>
          </>
        }
      />

      {countries.status === 'loading' ? (
        <Card>
          <LoadingState label="Loading country dataset" rows={5} />
        </Card>
      ) : null}

      {countries.error ? (
        <Card>
          <ErrorState
            code={countries.error.code}
            description={countries.error.message}
            onRetry={countries.refresh}
          />
        </Card>
      ) : null}

      {countries.warning ? (
        <p className="rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-[11px] text-warn">
          Showing cached country records because the latest request failed: {countries.warning}
        </p>
      ) : null}

      {countries.status === 'ready' && all.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Globe2 className="size-[18px]" aria-hidden />}
            title="No country records returned"
            description="The country source returned an empty list. Retry the request or check your network connection."
            action={
              <button
                type="button"
                onClick={countries.refresh}
                className="rounded-md border border-line bg-surface-2 px-3 py-1.5 text-[11.5px] text-muted hover:text-ink"
              >
                Retry
              </button>
            }
          />
        </Card>
      ) : null}

      {all.length > 0 ? (
        <div className="grid items-start gap-4 xl:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <CardHeader
                title="Country dataset"
                subtitle="Name, capital, ISO code, language or currency"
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
                <ul className="max-h-[520px] divide-y divide-line overflow-y-auto">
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
                          <CountryFlag country={country} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-medium text-ink">{country.name}</span>
                            <span className="mt-0.5 block truncate text-[10.5px] text-dim">
                              {country.capital.join(', ') || 'No capital listed'} · {country.region} · {country.cca2}
                            </span>
                          </span>
                          {active ? <Badge tone="accent">Selected</Badge> : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <CardFooter>
                <SourceMeta
                  provider={providerLabel}
                  fetchedAt={countries.fetchedAt}
                  stale={stale}
                  demo={countries.demo}
                  showIcon={false}
                  note={countries.demo ? 'built-in sample profiles' : '24 h memory cache'}
                />
              </CardFooter>
            </Card>

            <Card>
              <CardHeader title="Comparison" subtitle="Profiles in the current filter" />
              <div className="p-4">
                {filtered.length > 0 ? (
                  <DataTable
                    columns={COMPARISON_COLUMNS}
                    rows={filtered}
                    rowKey={(row) => row.cca3}
                    caption="Country comparison"
                  />
                ) : (
                  <EmptyState title="No rows to compare" description="Clear the filters to compare country profiles." />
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
                  action={<Badge tone={countries.demo ? 'accent' : 'ok'} dot>{countries.demo ? 'Demo profile' : 'Live profile'}</Badge>}
                />
                <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                  <CountryFlag country={selected} large />
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-ink">{selected.name}</div>
                    <div className="ap-numeric text-[10.5px] text-dim">{selected.cca2} / {selected.cca3}</div>
                  </div>
                </div>
                <div className="grid gap-px bg-line sm:grid-cols-2">
                  {[
                    ['Capital', selected.capital.join(', ') || DASH],
                    ['Region', [selected.region, selected.subregion].filter(Boolean).join(' · ')],
                    ['Population', formatNumber(selected.population, 0)],
                    ['Area', selected.area > 0 ? `${formatNumber(selected.area, 0)} km²` : DASH],
                    ['Languages', selected.languages.join(', ') || DASH],
                    ['Currencies', selected.currencies.join(', ') || DASH],
                    ['Timezones', selected.timezones.join(', ') || DASH],
                    ['Calling codes', selected.callingCodes.join(', ') || DASH],
                    ['Borders', selected.borders.length ? selected.borders.join(', ') : 'None (island or no land border)'],
                    ['Coordinates', selected.coordinates ? coordsLabel(selected.coordinates.latitude, selected.coordinates.longitude) : DASH],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-surface px-4 py-3">
                      <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{label}</div>
                      <div className="mt-1 break-words text-[11.5px] leading-snug text-ink">{value}</div>
                    </div>
                  ))}
                </div>
                <CardFooter>
                  <SourceMeta
                    provider={providerLabel}
                    fetchedAt={countries.fetchedAt}
                    stale={stale}
                    demo={countries.demo}
                    showIcon={false}
                  />
                  <Link to="/map" className="inline-flex items-center gap-1 text-[10.5px] text-accent-strong hover:text-accent">
                    <MapPin className="size-3" aria-hidden />
                    Open map
                  </Link>
                </CardFooter>
              </Card>
            ) : null}

            <Card>
              <CardHeader title="About this dataset" icon={<Info className="size-[15px] hidden" aria-hidden />} />
              <div className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
                {countries.demo ? (
                  <>
                    <p>These sample profiles come from the built-in AtlasPulse demo dataset. They are not live country records.</p>
                    <p>Population and area values are rounded sample figures and may not match current official estimates.</p>
                    <p>Turn off Demo mode in Settings to load the live country dataset.</p>
                  </>
                ) : (
                  <>
                    <p>Live profiles come from the public REST Countries dataset snapshot (countriesV3.1.json, ODbL 1.0), served by jsDelivr with a raw GitHub fallback. No API key is needed for this view.</p>
                    <p>Records are a snapshot and can lag official estimates for population and boundaries. Missing fields show a dash; no value is invented.</p>
                    <p>An optional server route with a REST Countries v5 key can take precedence when VITE_COUNTRIES_ENDPOINT is configured.</p>
                  </>
                )}
                <Link to="/settings" className="inline-flex items-center gap-1 text-[11px] text-accent-strong hover:text-accent">
                  Open settings <ArrowUpRight className="size-3" aria-hidden />
                </Link>
              </div>
              <CardFooter>
                <SourceMeta provider={providerLabel} fetchedAt={countries.fetchedAt} stale={stale} demo={countries.demo} showIcon={false} />
              </CardFooter>
            </Card>
          </aside>
        </div>
      ) : null}

      {!preferences.demoMode && countries.status === 'ready' && all.length > 0 ? (
        <p className="text-[10.5px] leading-relaxed text-dim">
          Source note: {LIVE_PROVIDER}. Flag images are served by flagcdn.com. Map data is not used to draw borders.
        </p>
      ) : null}
    </Page>
  );
}

function CountryFlag({ country, large = false }: { country: CountryRecord; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const size = large ? 'h-9 w-14' : 'h-6 w-9';
  if (failed || !country.flagUrl) {
    return (
      <span className={`flex ${size} shrink-0 items-center justify-center rounded border border-line bg-surface-2 text-[18px] leading-none`} aria-hidden>
        {country.flag}
      </span>
    );
  }
  return (
    <img
      src={country.flagUrl}
      alt={`Flag of ${country.name}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${size} shrink-0 rounded border border-line bg-surface-2 object-cover`}
    />
  );
}
