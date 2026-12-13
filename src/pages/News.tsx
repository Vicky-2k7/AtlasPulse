import { useState } from 'react';
import { Filter, Newspaper, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { Field, Input, Select } from '@/components/ui/Field';
import { Tabs } from '@/components/ui/Tabs';
import { NotConnectedState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';

const TOPICS = [
  { id: 'all', label: 'All coverage' },
  { id: 'world', label: 'World' },
  { id: 'climate', label: 'Climate' },
  { id: 'economy', label: 'Economy' },
  { id: 'security', label: 'Security' },
  { id: 'science', label: 'Science' },
] as const;

export function News() {
  const [topic, setTopic] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [timespan, setTimespan] = useState('24h');

  const runSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(query.trim());
  };

  const clearSearch = () => {
    setQuery('');
    setSubmitted('');
  };

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Newspaper className="size-3.5" aria-hidden />
            Explore · News
          </>
        }
        title="Live news explorer"
        description="Search global coverage by country, topic or phrase. Headlines keep their original source link. Nothing is rewritten or invented."
        meta={
          <>
            <Badge tone="neutral">GDELT DOC 2.0</Badge>
            <Badge tone="warn" dot>
              Feed not connected
            </Badge>
            <span className="text-[10.5px] text-dim">
              Verified 2026-12-13: article list answered 429, context feed answered 200. Both connect in Phase 3.
            </span>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-3.5 lg:flex-row lg:items-end">
          <form onSubmit={runSearch} className="flex flex-1 items-end gap-2">
            <div className="flex-1">
              <Field label="Search coverage" htmlFor="news-query" hint="Phrase, country or domain">
                <div className="relative">
                  <Input
                    id="news-query"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder='e.g. "energy security" sourcecountry:DE'
                    className="pr-9"
                    autoComplete="off"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-dim hover:text-ink"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  ) : null}
                </div>
              </Field>
            </div>
            <Button type="submit" variant="primary" icon={<Search className="size-3.5" aria-hidden />}>
              Search
            </Button>
          </form>
          <div className="flex items-end gap-2">
            <Field label="Window" htmlFor="news-window" className="w-[120px]">
              <Select id="news-window" value={timespan} onChange={(event) => setTimespan(event.target.value)}>
                <option value="1h">Last hour</option>
                <option value="24h">Last 24 h</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </Select>
            </Field>
            <span className="hidden items-center gap-1.5 text-[10.5px] text-dim lg:inline-flex lg:pb-2">
              <Filter className="size-3.5" aria-hidden />
              Country and domain filters need the live feed
            </span>
          </div>
        </div>
        <div className="px-3.5 py-2">
          <Tabs items={TOPICS.map((item) => ({ id: item.id, label: item.label }))} value={topic} onChange={setTopic} size="sm" />
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card className="flex flex-col">
          <CardHeader
            title="Coverage feed"
            subtitle={
              submitted
                ? `Query “${submitted}” · ${TOPICS.find((item) => item.id === topic)?.label ?? 'All coverage'} · ${timespan}`
                : `${TOPICS.find((item) => item.id === topic)?.label ?? 'All coverage'} · last ${timespan}`
            }
            action={<Badge tone="neutral">Cursor: newest first</Badge>}
          />
          <div className="flex-1">
            {submitted ? (
              <NotConnectedState
                provider="GDELT"
                feature={`News search for “${submitted}”`}
                note="The query is accepted, but no news provider is connected in Phase 1. No placeholder headlines are shown in its place."
              />
            ) : (
              <NotConnectedState provider="GDELT" feature="Coverage feed" />
            )}

            {/* The row shape, described in words instead of placeholder articles */}
            <div className="border-t border-line px-4 py-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] tracking-[0.1em] text-dim uppercase">Each row will show</span>
                <Badge tone="neutral">No article data</Badge>
              </div>
              <ul className="grid gap-1.5 text-[10.5px] text-dim sm:grid-cols-2">
                {['Headline, linked to the publisher', 'Publisher domain', 'Seen time in UTC', 'Language and country'].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <span className="size-1 rounded-full bg-line-strong" aria-hidden />
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
            <SourceMeta provider="GDELT" fetchedAt={null} note="article body not provided by the source" />
            <span className="text-[10.5px] text-dim">Max 250 records per request</span>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Ingestion rules" subtitle="How this feed will behave" />
            <ul className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
              <li>One provider request every five seconds at most.</li>
              <li>Results cached for ten minutes and shared between users.</li>
              <li>Rate limits (HTTP 429) are shown as a temporary limit, not an empty world.</li>
              <li>Every headline links to the publisher's page and shows its domain.</li>
            </ul>
          </Card>

          <Card>
            <CardHeader title="Filters" subtitle="Available with the live feed" action={<Badge tone="neutral">Phase 3</Badge>} />
            <ul className="divide-y divide-line text-[11px]">
              {[
                ['Country', 'ISO code, e.g. DE'],
                ['Domain', 'e.g. reuters.com'],
                ['Language', 'e.g. English'],
                ['Time window', 'Set above, applies now'],
              ].map(([label, body]) => (
                <li key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-muted">{label}</span>
                  <span className="text-right text-[10.5px] text-dim">{body}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-dim">
              Search, topic and window apply to the query now. Country and domain inputs appear once GDELT answers, so
              no empty field pretends to filter anything.
            </div>
          </Card>
        </aside>
      </div>
    </Page>
  );
}
