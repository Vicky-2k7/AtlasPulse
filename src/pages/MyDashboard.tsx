import { useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { WidgetBlock } from '@/components/dashboard/WidgetBlock';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader, Section } from '@/components/ui/Page';
import { Switch } from '@/components/ui/Switch';
import { WIDGETS, useWidgetLayout, widgetById } from '@/features/dashboard/widgets';
import { cn } from '@/lib/cn';

export function MyDashboard() {
  const { layout, toggleHidden, move, reset } = useWidgetLayout();
  const [customising, setCustomising] = useState(false);

  const visible = layout.order
    .map((id) => widgetById(id))
    .filter((widget): widget is NonNullable<typeof widget> => Boolean(widget) && !layout.hidden.includes(widget!.id));

  return (
    <Page className="space-y-6">
      <PageHeader
        eyebrow="Personal workspace"
        title="Your dashboard"
        description="Choose what you see and the order you see it in. Layout is saved in this browser until accounts arrive in Phase 2."
        actions={
          <>
            <Button
              variant={customising ? 'primary' : 'secondary'}
              onClick={() => setCustomising((value) => !value)}
              icon={customising ? <Eye className="size-3.5" aria-hidden /> : <EyeOff className="size-3.5" aria-hidden />}
            >
              {customising ? 'Finish customising' : 'Customise layout'}
            </Button>
            <Button variant="ghost" icon={<RotateCcw className="size-3.5" aria-hidden />} onClick={reset}>
              Reset
            </Button>
          </>
        }
        meta={
          <>
            <Badge tone="neutral">{visible.length} of {WIDGETS.length} widgets visible</Badge>
            <Badge tone="accent">Saved locally</Badge>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_290px]">
        <div className={cn('grid gap-4', customising ? 'md:grid-cols-2' : 'md:grid-cols-2')}>
          {visible.length === 0 ? (
            <Card className="md:col-span-2">
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <p className="text-[13px] font-medium text-ink">Every widget is hidden</p>
                <p className="mt-1 max-w-sm text-[11.5px] text-dim">
                  Turn at least one widget back on to see your dashboard.
                </p>
                <Button className="mt-4" variant="primary" onClick={() => setCustomising(true)}>
                  Open the widget list
                </Button>
              </div>
            </Card>
          ) : (
            visible.map((widget) => (
              <div key={widget.id} className="relative">
                <WidgetBlock
                  widget={widget}
                  route={
                    widget.id === 'saved'
                      ? '/saved'
                      : widget.id === 'briefing'
                        ? '/assistant'
                        : `/${widget.id === 'quakes' ? 'earthquakes' : widget.id === 'space' ? 'space' : widget.id}`
                  }
                />
                {customising ? (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-accent/25 bg-accent-soft/40 px-2 py-1.5">
                    <span className="text-[10.5px] text-accent-strong">Position {layout.order.indexOf(widget.id) + 1}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Move ${widget.title} up`}
                        onClick={() => move(widget.id, -1)}
                      >
                        <ChevronUp className="size-3.5" aria-hidden />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Move ${widget.title} down`}
                        onClick={() => move(widget.id, 1)}
                      >
                        <ChevronDown className="size-3.5" aria-hidden />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleHidden(widget.id)}>
                        Hide
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Widgets" subtitle="Visibility and order" />
            <ul className="divide-y divide-line">
              {layout.order.map((id, index) => {
                const widget = widgetById(id);
                if (!widget) return null;
                const hidden = layout.hidden.includes(id);
                return (
                  <li key={id} className="flex items-center justify-between gap-2 px-3.5 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="ap-numeric w-4 shrink-0 text-[10px] text-dim">{index + 1}</span>
                      <widget.icon className="size-3.5 shrink-0 text-dim" aria-hidden />
                      <span className={cn('truncate text-[11.5px]', hidden ? 'text-dim line-through' : 'text-muted')}>
                        {widget.title}
                      </span>
                    </div>
                    <Switch
                      checked={!hidden}
                      onChange={() => toggleHidden(id)}
                      label={`Show ${widget.title}`}
                      hideLabel
                    />
                  </li>
                );
              })}
            </ul>
          </Card>

          <Section title="How customisation works">
            <div className="rounded-md border border-line bg-surface p-3.5 text-[11px] leading-relaxed text-dim">
              Order and visibility are stored in this browser. Server-side layout, per-device sync and account
              storage arrive with Phase 2 and Phase 5.
            </div>
          </Section>
        </aside>
      </div>
    </Page>
  );
}
