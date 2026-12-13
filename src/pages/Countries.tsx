import { useMemo, useState } from 'react';
import { Globe2, RotateCcw, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Field, Input, Select } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, NotConnectedState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';

interface CountryRow {
  code: string;
  name: string;
  region: string;
  capital: string;
  population: number;
}

/** The snapshot table exists in the design; it is empty until Phase 3. */
const SNAPSHOT: CountryRow[] = [];

const REGIONS = ['All regions', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania', 'Antarctic'] as const;

const columns: Column<CountryRow>[] = [
  {
    key: 'name',
    header: 'Country',
    render: (row) => (
      <span className="flex items-center gap-2">
        <span className="ap-numeric rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] text-dim">
          {row.code}
        </span>
        <span className="text-ink">{row.name}</span>
      </span>
    ),
  },
  { key: 'region', header: 'Region', render: (row) => row.region },
  { key: 'capital', header: 'Capital', render: (row) => row.capital || '—' },
  {
    key: 'population',
    header: 'Population',
    render: (row) => row.population.toLocaleString('en'),
    align: 'right',
    mono: true,
  },
];

export function Countries() {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string>('All regions');

  const filtered = useMemo(
    () =>
      SNAPSHOT.filter((country) => {
        const matchesQuery = query.trim().length === 0 || country.name.toLowerCase().includes(query.toLowerCase());
        const matchesRegion = region === 'All regions' || country.region === region;
        return matchesQuery && matchesRegion;
      }),
    [query, region],
  );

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
        description="Profiles, capitals, populations, currencies, languages, borders and time zones. Country data is snapshotted once a day so the explorer stays available when the provider is not."
        meta={
          <>
            <Badge tone="neutral">REST Countries v5</Badge>
            <Badge tone="warn" dot>
              Snapshot not built
            </Badge>
            <span className="text-[10.5px] text-dim">
              v3.1 is retired; v5 needs a key and allows 1,000 requests a month. One daily snapshot stays inside that.
            </span>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 p-3.5 md:flex-row md:items-end">
          <Field label="Search countries" htmlFor="country-search" className="flex-1">
            <div className="relative">
              <Input
                id="country-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Name, capital or ISO code"
                className="pl-8"
                autoComplete="off"
              />
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-dim" aria-hidden />
            </div>
          </Field>
          <Field label="Region" htmlFor="country-region" className="w-full md:w-[190px]">
            <Select id="country-region" value={region} onChange={(event) => setRegion(event.target.value)}>
              {REGIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Button
            variant="secondary"
            icon={<RotateCcw className="size-3.5" aria-hidden />}
            onClick={() => {
              setQuery('');
              setRegion('All regions');
            }}
            disabled={!query && region === 'All regions'}
          >
            Reset
          </Button>
        </div>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Countries"
            subtitle={`${filtered.length} of ${SNAPSHOT.length} in the local snapshot`}
            action={<Badge tone="neutral">ISO 3166</Badge>}
          />
          <DataTable
            columns={columns}
            rows={filtered}
            rowKey={(row) => row.code}
            caption="Countries"
            empty={
              query || region !== 'All regions' ? (
                <EmptyState
                  icon={<Search className="size-[18px]" aria-hidden />}
                  title="No countries in the snapshot"
                  description="The snapshot is empty in Phase 1, so no filter can match. This is not an error: the source is not connected yet."
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setQuery('');
                        setRegion('All regions');
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <NotConnectedState provider="REST Countries" feature="Country snapshot" />
              )
            }
          />
          <div className="border-t border-line px-4 py-2.5">
            <SourceMeta provider="REST Countries" fetchedAt={null} note="daily snapshot · 24 h cache" />
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Country profile" subtitle="What each record will contain" />
            <div className="p-4">
              <EmptyState
                icon={<Globe2 className="size-[18px]" aria-hidden />}
                title="No country selected"
                description="Open a country to see its profile. The snapshot must exist before a profile can be shown."
              />
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line p-4 text-[11px] text-muted">
              {[
                'Common and official name',
                'Flag and emoji',
                'Capital city',
                'Region and subregion',
                'Population',
                'Area',
                'Languages',
                'Currencies',
                'Borders',
                'Time zones',
                'Coordinates',
                'ISO codes',
              ].map((field) => (
                <li key={field} className="flex items-center gap-1.5">
                  <span className="size-1 rounded-full bg-line-strong" aria-hidden />
                  {field}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Comparison"
              subtitle="Two countries, side by side"
              action={<Badge tone="neutral">Phase 3</Badge>}
            />
            <div className="space-y-3 p-4">
              <p className="text-[11px] leading-relaxed text-muted">
                Comparison needs at least two country records. The selectors appear when the REST Countries snapshot
                exists, so no empty control suggests a feature that cannot answer.
              </p>
              <ul className="grid gap-1.5 text-[10.5px] text-dim">
                {['Population and area', 'Region and subregion', 'Languages and currencies', 'Borders and time zones'].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <span className="size-1 rounded-full bg-line-strong" aria-hidden />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
