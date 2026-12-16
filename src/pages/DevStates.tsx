import { useState } from 'react';
import { AlertTriangle, Check, Info, Loader2 } from 'lucide-react';
import { Badge, StatusDot } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Kbd } from '@/components/ui/Kbd';
import { Page, PageHeader, Section } from '@/components/ui/Page';
import { Metric, SourceMeta } from '@/components/ui/Provenance';
import { EmptyState, ErrorState, LoadingState, NotConnectedState } from '@/components/ui/States';
import { Switch } from '@/components/ui/Switch';
import { Segmented, Tabs } from '@/components/ui/Tabs';
import { WIDGETS } from '@/features/dashboard/widgets';

interface Fixture {
  code: string;
  label: string;
  value: number;
}

/** Fixtures for the gallery only. They never enter a product page. */
const FIXTURES: Fixture[] = [
  { code: 'A', label: 'Fixture row one', value: 1 },
  { code: 'B', label: 'Fixture row two', value: 2 },
];

const fixtureColumns: Column<Fixture>[] = [
  { key: 'code', header: 'Key', render: (row) => row.code, mono: true, width: '60px' },
  { key: 'label', header: 'Fixture label', render: (row) => row.label },
  { key: 'value', header: 'Value', render: (row) => row.value, align: 'right', mono: true },
];

const CHART_STATES = ['loading', 'ready', 'empty', 'error', 'not_configured'] as const;

/** Fixed timestamp for the stale-state demo: a literal, not a clock read. */
const STALE_AT = 1767225600000;

export function DevStates() {
  const [tab, setTab] = useState('states');
  const [dialog, setDialog] = useState(false);
  const [switchOn, setSwitchOn] = useState(true);
  const [segment, setSegment] = useState<'a' | 'b'>('a');

  return (
    <Page className="space-y-7">
      <PageHeader
        eyebrow="Development only"
        title="Design system and state gallery"
        description="Reference page for every shared component and every data state. Fixtures are labelled and never appear in the product."
        actions={<Badge tone="danger">Not part of the product</Badge>}
      />

      <Tabs
        items={[
          { id: 'states', label: 'Data states' },
          { id: 'components', label: 'Components' },
          { id: 'tokens', label: 'Tokens' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'states' ? (
        <div className="space-y-6">
          <Section title="Panel states" description="Each data region must handle all five.">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Card>
                <CardHeader title="Loading" subtitle="Skeletons, announced politely" />
                <LoadingState label="Fetching provider data" rows={4} />
              </Card>
              <Card>
                <CardHeader title="Ready" subtitle="Values with provenance" />
                <div className="space-y-3 p-4">
                  <div className="grid grid-cols-2 gap-3">
                    <Metric label="Fixture value" value="12.4" unit="°C" hint="labelled fixture" />
                    <Metric label="Unknown value" value={null} hint="renders a dash" />
                  </div>
                  <SourceMeta provider="Fixture provider" fetchedAt={new Date()} />
                </div>
              </Card>
              <Card>
                <CardHeader title="Empty" subtitle="The source answered with nothing" />
                <EmptyState title="No rows in this fixture" description="This labelled specimen has no matching rows." />
              </Card>
              <Card>
                <CardHeader title="Error" subtitle="Safe message" />
                <ErrorState code="UPSTREAM_TIMEOUT" />
              </Card>
              <Card>
                <CardHeader title="Not connected" subtitle="The honest default" />
                <NotConnectedState provider="Open-Meteo" feature="Weather" />
              </Card>
              <Card>
                <CardHeader title="Stale" subtitle="Old data is labelled, never hidden" />
                <div className="space-y-3 p-4">
                  <SourceMeta provider="GDELT" fetchedAt={STALE_AT} stale />
                  <p className="text-[11px] text-dim">A stale badge must accompany the timestamp.</p>
                </div>
              </Card>
            </div>
          </Section>

          <Section title="Chart frames" description="All five states in a data container.">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {CHART_STATES.map((state) => (
                <ChartFrame
                  key={state}
                  title={`Chart · ${state}`}
                  subtitle="Fixture container"
                  state={state}
                  provider="Fixture provider"
                  height={150}
                  fetchedAt={state === 'ready' ? new Date() : null}
                >
                  <div className="flex h-full items-center justify-center text-[11px] text-dim">
                    Example chart area for this state.
                  </div>
                </ChartFrame>
              ))}
            </div>
          </Section>

          <Section title="Tables" description="Empty and populated, with a caption.">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="overflow-hidden">
                <CardHeader title="Fixture rows" subtitle="Labelled test data" />
                <DataTable columns={fixtureColumns} rows={FIXTURES} rowKey={(row) => row.code} caption="Fixture table" />
              </Card>
              <Card className="overflow-hidden">
                <CardHeader title="Empty table" subtitle="Falls back to a state" />
                <DataTable
                  columns={fixtureColumns}
                  rows={[]}
                  rowKey={(row) => row.code}
                  empty={<EmptyState title="No rows" description="This is the empty state, not an error." />}
                />
              </Card>
            </div>
          </Section>
        </div>
      ) : null}

      {tab === 'components' ? (
        <div className="space-y-6">
          <Section title="Buttons" description="Five variants, four sizes, loading and disabled.">
            <Card className="space-y-4 p-4">
              <p className="text-[11px] leading-relaxed text-dim">
                Static specimens. These example buttons show how the styles look and do not perform actions.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className={buttonClasses('primary')}>Primary</span>
                <span className={buttonClasses('secondary')}>Secondary</span>
                <span className={buttonClasses('subtle')}>Subtle</span>
                <span className={buttonClasses('ghost')}>Ghost</span>
                <span className={buttonClasses('danger')}>Danger</span>
                <span className={buttonClasses('primary')}><Loader2 className="size-4 animate-spin" aria-hidden />Loading</span>
                <span className={`${buttonClasses('secondary')} opacity-45`}>Disabled</span>
                <span aria-hidden className={buttonClasses('secondary', 'icon')}><Info className="size-4" /></span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={buttonClasses('secondary', 'sm')}>Small</span>
                <span className={buttonClasses('secondary', 'md')}>Medium</span>
                <span className={buttonClasses('secondary', 'lg')}>Large</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-dim">
                  Shortcut <Kbd>K</Kbd>
                </span>
              </div>
            </Card>
          </Section>

          <Section title="Badges and status" description="Tone carries meaning, dot carries state.">
            <Card className="flex flex-wrap items-center gap-2 p-4">
              <Badge tone="neutral" dot>Neutral</Badge>
              <Badge tone="accent" dot>Accent</Badge>
              <Badge tone="ok" dot>Verified</Badge>
              <Badge tone="warn" dot>Delayed</Badge>
              <Badge tone="danger" dot>Error</Badge>
              <Badge tone="info" dot>Info</Badge>
              <span className="flex items-center gap-3 pl-2 text-[11px] text-muted">
                <StatusDot tone="ok" pulse /> live
                <StatusDot tone="warn" /> degraded
                <StatusDot tone="danger" /> down
              </span>
            </Card>
          </Section>

          <Section title="Form controls" description="Labels are always associated.">
            <Card className="grid gap-4 p-4 sm:grid-cols-2">
              <Field label="Text input" htmlFor="dev-input" hint="Hint text">
                <Input id="dev-input" placeholder="Placeholder" />
              </Field>
              <Field label="Select" htmlFor="dev-select">
                <Select id="dev-select">
                  <option>First option</option>
                  <option>Second option</option>
                </Select>
              </Field>
              <Field label="Textarea" htmlFor="dev-textarea" className="sm:col-span-2">
                <Textarea id="dev-textarea" placeholder="Long text" />
              </Field>
              <div className="sm:col-span-2">
                <Switch
                  checked={switchOn}
                  onChange={setSwitchOn}
                  label="Switch control"
                  description="Works with the keyboard and announces its state."
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                <Segmented
                  ariaLabel="Segmented example"
                  value={segment}
                  onChange={setSegment}
                  options={[
                    { value: 'a', label: 'Option A' },
                    { value: 'b', label: 'Option B' },
                  ]}
                />
                <Button variant="secondary" size="sm" onClick={() => setDialog(true)}>
                  Open dialog
                </Button>
              </div>
            </Card>
          </Section>

          <Section title="Widget catalogue" description="Every dashboard widget, before connection.">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {WIDGETS.map((widget) => (
                <Card key={widget.id} className="flex items-center gap-3 p-3">
                  <span className="flex size-8 items-center justify-center rounded border border-line bg-surface-2 text-dim">
                    <widget.icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] text-ink">{widget.title}</span>
                    <span className="block truncate text-[10.5px] text-dim">{widget.provider}</span>
                  </span>
                  <Badge tone="neutral">{widget.phase}</Badge>
                </Card>
              ))}
            </div>
          </Section>

          <Section title="Feedback" description="Inline messages keep their meaning without colour.">
            <div className="grid gap-3 md:grid-cols-3">
              {[
                { icon: Check, tone: 'border-ok/30 bg-ok/10 text-ok', text: 'Saved to this device.' },
                { icon: AlertTriangle, tone: 'border-warn/30 bg-warn/10 text-warn', text: 'Source delayed by 40 minutes.' },
                { icon: Info, tone: 'border-line bg-surface-2 text-muted', text: 'Cache hit served within 15 minutes.' },
              ].map((item) => (
                <div key={item.text} className={`flex items-start gap-2 rounded-md border px-3 py-2.5 text-[11.5px] ${item.tone}`}>
                  <item.icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {item.text}
                </div>
              ))}
            </div>
          </Section>
        </div>
      ) : null}

      {tab === 'tokens' ? (
        <div className="space-y-6">
          <Section title="Surfaces" description="Semantic tokens, not raw hex values, in components.">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['bg', 'bg-bg'],
                ['elev', 'bg-elev'],
                ['surface', 'bg-surface'],
                ['surface-2', 'bg-surface-2'],
                ['accent', 'bg-accent'],
                ['accent-soft', 'bg-accent-soft'],
                ['ok', 'bg-ok'],
                ['danger', 'bg-danger'],
              ].map(([label, className]) => (
                <div key={label} className="overflow-hidden rounded-md border border-line">
                  <div className={`h-14 ${className}`} />
                  <div className="bg-surface px-2 py-1.5 text-[10px] text-dim">{label}</div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Type scale" description="Inter for text, JetBrains Mono for figures.">
            <Card className="space-y-3 p-4">
              <div className="text-[26px] font-semibold tracking-[-0.02em] text-ink">Page title 26 / 600</div>
              <div className="text-[14px] font-medium text-ink">Section title 14 / 500</div>
              <div className="text-[12.5px] leading-relaxed text-muted">
                Body 12.5 / 400. Used for descriptions and table cells, with a 1.7 line height for reading.
              </div>
              <div className="text-[10.5px] tracking-[0.08em] text-dim uppercase">Label 10.5 / 500 / tracked</div>
              <div className="ap-numeric text-[22px] text-ink">1,204.56</div>
            </Card>
          </Section>
        </div>
      ) : null}

      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title="Dialog example"
        description="Escape closes it, focus is trapped, and the trigger regains focus."
        footer={
          <Button variant="primary" onClick={() => setDialog(false)}>
            Close
          </Button>
        }
      >
        <p className="text-[12px] leading-relaxed text-muted">
          Dialogs are used for focused tasks only: adding a place, confirming a destructive action.
        </p>
      </Dialog>
    </Page>
  );
}
