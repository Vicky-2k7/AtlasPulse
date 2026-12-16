import { useCallback, useState } from 'react';
import { CalendarRange, ExternalLink, ImageOff, Rocket } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Input } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { getApod } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';

function plainTextFromHtml(markup: string) {
  const parsed = new DOMParser().parseFromString(markup, 'text/html');
  return parsed.body.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

export function Space() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [submittedDate, setSubmittedDate] = useState(today);
  const loadApod = useCallback((signal: AbortSignal) => getApod(submittedDate, signal), [submittedDate]);
  const apod = useProviderData(`nasa-apod:${submittedDate}`, loadApod);
  const record = apod.data;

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
        description="The NASA astronomy picture of the day, with its explanation and supplied credit. Copyright varies by entry; use the official link and check its specific credit."
        meta={
          <>
            <Badge tone="neutral">NASA APOD</Badge>
            <Badge tone={apod.status === 'ready' ? (apod.stale ? 'warn' : 'ok') : apod.error ? 'danger' : 'warn'} dot>
              {apod.status === 'ready' ? (apod.stale ? 'Stale data' : 'Connected') : apod.error ? 'Source error' : 'Loading'}
            </Badge>
            <span className="text-[10.5px] text-dim">NASA APOD WordPress feed · no API key required</span>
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
              required
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
          <Button variant="primary" disabled={!date || date < '1995-06-16' || date > today} onClick={() => setSubmittedDate(date)} icon={<CalendarRange className="size-3.5" aria-hidden />}>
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
            action={<Badge tone={record?.mediaType === 'image' ? 'ok' : 'neutral'} dot>{record?.mediaType ?? (apod.status === 'loading' ? 'Loading' : 'No media')}</Badge>}
          />
          <div className="relative flex aspect-[16/10] items-center justify-center border-b border-line bg-surface-2">
            {record?.mediaType === 'image' && record.url ? (
              <a href={record.permalink} target="_blank" rel="noreferrer" className="absolute inset-0">
                <img src={record.url} alt={record.alt || record.title} className="size-full object-contain" loading="lazy" />
              </a>
            ) : apod.status === 'loading' ? (
              <LoadingState label={`Fetching NASA APOD for ${submittedDate}`} rows={4} />
            ) : apod.error ? (
              <ErrorState code={apod.error.code} description={apod.error.message} onRetry={apod.refresh} />
            ) : record ? (
              <div className="relative flex flex-col items-center gap-2 px-5 text-center">
                <div className="flex size-11 items-center justify-center rounded-md border border-line bg-elev text-dim"><ImageOff className="size-5" aria-hidden /></div>
                <p className="text-[12.5px] font-medium text-muted">This APOD is {record.mediaType}</p>
                <a href={record.permalink} target="_blank" rel="noreferrer" className="text-[11px] text-accent-strong hover:text-accent">Open the official NASA entry</a>
              </div>
            ) : (
              <EmptyState icon={<ImageOff className="size-5" aria-hidden />} title="No APOD entry returned" description="NASA returned no media for this date." />
            )}
          </div>
          <div className="space-y-3 p-4">
            <div className="space-y-1.5">
              <div className="text-[10px] tracking-[0.1em] text-dim uppercase">Title</div>
              <p className="text-[15px] font-semibold leading-snug text-ink">{record?.title ?? 'No title available'}</p>
            </div>
            <div className="space-y-2">
              <div className="text-[10px] tracking-[0.1em] text-dim uppercase">Explanation</div>
              <p className="max-h-56 overflow-y-auto text-[11.5px] leading-relaxed text-muted">{record ? plainTextFromHtml(record.explanation) : 'Explanation text is unavailable for this date.'}</p>
            </div>
            {apod.warning ? <p className="rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-[11px] text-warn">Showing cached APOD data: {apod.warning}</p> : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
            <SourceMeta provider="NASA APOD" fetchedAt={apod.fetchedAt} stale={apod.stale} note="3 h memory cache" />
            <span className="inline-flex items-center gap-1.5 text-[10.5px] text-dim">
              <ExternalLink className="size-3" aria-hidden />
              {record ? <a href={record.permalink} target="_blank" rel="noreferrer" className="text-accent-strong hover:text-accent">Official APOD entry</a> : 'Official permalink unavailable'}
            </span>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Record details" subtitle="Fields returned by the feed" />
            <ul className="divide-y divide-line text-[11.5px]">
              {[
                ['Date', record?.date ?? '—'],
                ['Media type', record?.mediaType ?? '—'],
                ['Credit', record?.credit || 'Not supplied'],
                ['Copyright', record?.copyright || 'Not supplied'],
              ].map(([label, value]) => (
                <li key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-dim">{label}</span>
                  <span className="ap-numeric text-right text-muted">{value}</span>
                </li>
              ))}
            </ul>
            {record?.hdUrl ? <a href={record.hdUrl} target="_blank" rel="noreferrer" className="block border-t border-line px-4 py-2.5 text-[11px] text-accent-strong hover:text-accent">Open high-resolution image</a> : null}
          </Card>

          <Card>
            <CardHeader title="Source note" />
            <div className="px-4 pt-3 pb-4 text-[11px] leading-relaxed text-muted">
              NASA APOD entries may include third-party material. AtlasPulse preserves supplied credit and
              copyright fields, links to the official page for each entry and does not re-host media.
            </div>
            <div className="border-t border-line px-4 py-2.5"><SourceMeta provider="NASA APOD WordPress feed" fetchedAt={apod.fetchedAt} stale={apod.stale} /></div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
