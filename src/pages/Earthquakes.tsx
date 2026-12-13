import { useState } from 'react';
import { Activity, ArrowUpRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Field, Input, Select } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, NotConnectedState } from '@/components/ui/States';

interface QuakeRow {
  id: string;
  time: string;
  magnitude: number;
  place: string;
  depth: number;
}

/** No rows exist before the USGS integration. The table type is real, the data is not. */
const ROWS: QuakeRow[] = [];

const columns: Column<QuakeRow>[] = [
  { key: 'time', header: 'Event time', render: (row) => row.time, width: '150px' },
  {
    key: 'mag',
    header: 'Mag',
    render: (row) => row.magnitude.toFixed(1),
    align: 'right',
    mono: true,
    width: '64px',
  },
  { key: 'place', header: 'Place', render: (row) => row.place },
  { key: 'depth', header: 'Depth', render: (row) => `${row.depth} km`, align: 'right', mono: true, width: '90px' },
];

export function Earthquakes() {
  const [window, setWindow] = useState('24h');
  const [minMagnitude, setMinMagnitude] = useState('2.5');
  const [place, setPlace] = useState('');

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Activity className="size-3.5" aria-hidden />
            Explore · Earthquakes
          </>
        }
        title="Earthquake monitor"
        description="Recent seismic events from the USGS catalogue, with magnitude, place, depth and event time. Times are shown in UTC and in your local time zone."
        actions={
          <Link to="/map" className={buttonClasses('secondary', 'md')}>
            Open on map
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        }
        meta={
          <>
            <Badge tone="neutral">USGS FDSN event API</Badge>
            <Badge tone="warn" dot>
              Not connected
            </Badge>
            <span className="text-[10.5px] text-dim">No key required · cached for 5 minutes</span>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        {[
          { label: 'Events in window', hint: 'USGS · Phase 3' },
          { label: 'Strongest magnitude', hint: 'USGS · Phase 3' },
          { label: 'Median depth', hint: 'USGS · Phase 3' },
          { label: 'Tsunami flags', hint: 'USGS · Phase 3' },
        ].map((stat) => (
          <div key={stat.label} className="bg-surface px-4 py-3.5">
            <div className="text-[9.5px] font-medium tracking-[0.1em] text-dim uppercase">{stat.label}</div>
            <div className="ap-numeric mt-2 text-[22px] leading-none text-dim">—</div>
            <div className="mt-2 text-[10px] text-dim">{stat.hint}</div>
          </div>
        ))}
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-3.5 lg:flex-row lg:items-end">
          <div className="flex items-center gap-2 text-[10.5px] tracking-[0.08em] text-dim uppercase lg:pb-2">
            <SlidersHorizontal className="size-3.5" aria-hidden />
            Filters
          </div>
          <Field label="Window" htmlFor="quake-window" className="w-[150px]">
            <Select id="quake-window" value={window} onChange={(event) => setWindow(event.target.value)}>
              <option value="1h">Last hour</option>
              <option value="24h">Last 24 h</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </Select>
          </Field>
          <Field label="Minimum magnitude" htmlFor="quake-mag" className="w-[170px]">
            <Select id="quake-mag" value={minMagnitude} onChange={(event) => setMinMagnitude(event.target.value)}>
              <option value="0">All events</option>
              <option value="2.5">2.5 and above</option>
              <option value="4.5">4.5 and above</option>
              <option value="6">6.0 and above</option>
            </Select>
          </Field>
          <Field label="Place contains" htmlFor="quake-place" className="min-w-[200px] flex-1">
            <Input
              id="quake-place"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              placeholder="e.g. Chile, Japan, Pacific"
            />
          </Field>
          <Button
            variant="secondary"
            icon={<RotateCcw className="size-3.5" aria-hidden />}
            onClick={() => {
              setWindow('24h');
              setMinMagnitude('2.5');
              setPlace('');
            }}
            disabled={window === '24h' && minMagnitude === '2.5' && place.trim().length === 0}
          >
            Reset
          </Button>
        </div>
        <p className="border-t border-line px-3.5 py-2 text-[10.5px] text-dim">
          Filters apply to the query immediately and to the next USGS request in Phase 3. The row count stays empty
          until USGS answers.
        </p>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Event list"
            subtitle={`Magnitude ${minMagnitude === '0' ? 'all' : `${minMagnitude}+`} · ${window}${
              place.trim() ? ` · place “${place.trim()}”` : ''
            }`}
            action={<Badge tone="neutral">UTC + local time</Badge>}
          />
          <DataTable
            columns={columns}
            rows={ROWS}
            rowKey={(row) => row.id}
            caption="Recent earthquakes"
            empty={<NotConnectedState provider="USGS" feature="Earthquake catalogue" />}
          />
          <div className="border-t border-line px-4 py-2.5 text-[10.5px] text-dim">
            Event rows will link to the official USGS event page. AtlasPulse never reports a quake that USGS has
            not published.
          </div>
        </Card>

        <div className="space-y-4">
          <ChartFrame
            title="Magnitude distribution"
            subtitle="Events per magnitude band in the window"
            state="not_configured"
            provider="USGS"
            height={190}
          />
          <Card>
            <CardHeader title="Map view" subtitle="Events as map markers" />
            <div className="p-4">
              <EmptyState
                icon={<Activity className="size-[18px]" aria-hidden />}
                title="No event overlay yet"
                description="The map shows your saved places now. Earthquake markers arrive with the USGS integration."
                action={
                  <Link to="/map" className={buttonClasses('secondary', 'sm')}>
                    Open the map
                  </Link>
                }
              />
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
