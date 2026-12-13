import { useState } from 'react';
import { CalendarRange, ExternalLink, ImageOff, Rocket } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Input } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, NotConnectedState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';

export function Space() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [submittedDate, setSubmittedDate] = useState(today);

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Rocket className="size-3.5" aria-hidden />
            Explore · Space
          </>
        }
        title="Space discovery"
        description="The NASA astronomy picture of the day, with its explanation and credit. Images and text belong to NASA and their credited authors."
        meta={
          <>
            <Badge tone="neutral">NASA APOD</Badge>
            <Badge tone="warn" dot>
              Not connected
            </Badge>
            <span className="text-[10.5px] text-dim">
              Verified 2026-12-13: the legacy api.nasa.gov APOD endpoint answered 503. The NASA WordPress feed answered 200 and needs no key.
            </span>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-end">
          <Field label="Picture date" htmlFor="space-date" hint="From 1995-06-16" className="w-full sm:w-[210px]">
            <Input
              id="space-date"
              type="date"
              value={date}
              max={today}
              min="1995-06-16"
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
          <Button variant="primary" onClick={() => setSubmittedDate(date)} icon={<CalendarRange className="size-3.5" aria-hidden />}>
            Load date
          </Button>
          <span className="pb-1.5 text-[10.5px] text-dim">
            Showing: <span className="ap-numeric text-muted">{submittedDate}</span>
          </span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Astronomy picture of the day"
            subtitle={submittedDate}
            action={<Badge tone="warn" dot>No media</Badge>}
          />
          <div className="relative flex aspect-[16/10] items-center justify-center border-b border-line bg-surface-2">
            <div className="ap-grid-bg absolute inset-0 opacity-50" aria-hidden />
            <div className="relative flex flex-col items-center gap-2 text-center">
              <div className="flex size-11 items-center justify-center rounded-md border border-line bg-elev text-dim">
                <ImageOff className="size-5" aria-hidden />
              </div>
              <p className="text-[12.5px] font-medium text-muted">Media appears with the NASA feed</p>
              <p className="max-w-[36ch] text-[11px] leading-relaxed text-dim">
                No substitute image is used. The frame keeps its final proportions so the layout does not jump
                when the real picture arrives.
              </p>
            </div>
          </div>
          <div className="space-y-3 p-4">
            <div className="space-y-1.5">
              <div className="text-[10px] tracking-[0.1em] text-dim uppercase">Title</div>
              <div className="h-3.5 w-2/3 rounded bg-surface-2" aria-hidden />
            </div>
            <div className="space-y-2">
              <div className="text-[10px] tracking-[0.1em] text-dim uppercase">Explanation</div>
              <div className="ap-fade-in space-y-1.5" aria-hidden>
                {[100, 96, 88, 94, 60].map((width, index) => (
                  <div key={index} className="h-2.5 rounded bg-surface-2" style={{ width: `${width}%` }} />
                ))}
              </div>
              <p className="pt-1 text-[11px] text-dim">
                Explanation text is sanitised before display and keeps its NASA credit line.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
            <SourceMeta provider="NASA APOD" fetchedAt={null} note="3 h cache" />
            <span className="inline-flex items-center gap-1.5 text-[10.5px] text-dim">
              <ExternalLink className="size-3" aria-hidden />
              Permalink appears with the picture
            </span>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Record details" subtitle="Fields returned by the feed" />
            <ul className="divide-y divide-line text-[11.5px]">
              {[
                ['Date', '—'],
                ['Media type', 'image, video or iframe'],
                ['Credit', '—'],
                ['Copyright', '—'],
                ['Permalink', '—'],
                ['HD image', '—'],
              ].map(([label, value]) => (
                <li key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-dim">{label}</span>
                  <span className="ap-numeric text-right text-muted">{value}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Archive" subtitle="Browse earlier pictures" />
            <div className="p-4">
              <EmptyState
                icon={<Rocket className="size-[18px]" aria-hidden />}
                title="Archive is empty"
                description="The archive fills once the feed is connected. It will show thumbnails with dates, never invented entries."
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Source note" />
            <div className="px-4 pt-3 pb-4 text-[11px] leading-relaxed text-muted">
              APOD text and images are credited to NASA and, where stated, the individual author. AtlasPulse
              links to the official page for each entry and does not re-host media.
            </div>
            <div className="border-t border-line px-4 py-2.5">
              <NotConnectedState provider="NASA" feature="Space feed" compact className="!py-0" />
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
