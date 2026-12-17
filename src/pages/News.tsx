import { useCallback, useState } from 'react';
import { Filter, Newspaper, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { Field, Input, Select } from '@/components/ui/Field';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { getNews } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { formatDateTime } from '@/lib/format';

const TOPICS = [
  { id: 'all', label: 'All coverage' },
  { id: 'world', label: 'World' },
  { id: 'climate', label: 'Climate' },
  { id: 'economy', label: 'Economy' },
  { id: 'security', label: 'Security' },
  { id: 'science', label: 'Science' },
] as const;

function formatSeenAt(value: string) {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(value);
  if (!match) return value || 'Time not supplied';
  return `${formatDateTime(new Date(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}Z`), 'UTC')} UTC`;
}

export function News() {
  const [topic, setTopic] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [country, setCountry] = useState('');
  const [domain, setDomain] = useState('');
  const [submittedCountry, setSubmittedCountry] = useState('');
  const [submittedDomain, setSubmittedDomain] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [timespan, setTimespan] = useState('24h');

  const providerQuery = [
    submitted,
    submittedCountry ? `sourcecountry:${submittedCountry}` : '',
    submittedDomain ? `domain:${submittedDomain}` : '',
  ].filter(Boolean).join(' ');
  const newsKey = `gdelt:${providerQuery}:${topic}:${timespan}`;
  const loadNews = useCallback((signal: AbortSignal) => getNews(providerQuery, topic, timespan, signal), [providerQuery, topic, timespan]);
  const news = useProviderData(newsKey, loadNews);

  const runSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedCountry = country.trim().toUpperCase();
    const normalizedDomain = domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (normalizedCountry && !/^[A-Z]{2}$/.test(normalizedCountry)) {
      setInputError('Country must be a two-letter ISO code, such as DE or JP.');
      return;
    }
    if (normalizedDomain && !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(normalizedDomain)) {
      setInputError('Enter a domain such as reuters.com, without a path.');
      return;
    }
    setInputError(null);
    setSubmitted(query.trim());
    setSubmittedCountry(normalizedCountry);
    setSubmittedDomain(normalizedDomain);
  };

  const clearSearch = () => {
    setQuery('');
    setSubmitted('');
    setCountry('');
    setDomain('');
    setSubmittedCountry('');
    setSubmittedDomain('');
    setInputError(null);
  };

  const searchStatus = news.status === 'ready' ? (news.demo ? 'Demo data' : news.stale ? 'Stale results' : 'Connected') : news.status === 'error' ? 'Source error' : 'Loading';
  const searchTone = news.status === 'ready' ? (news.demo ? 'accent' : news.stale ? 'warn' : 'ok') : news.status === 'error' ? 'danger' : 'warn';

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
            <Badge tone="neutral">GDELT Context 2.0</Badge>
          <Badge tone={searchTone} dot>
            {searchStatus}
            </Badge>
          <span className="text-[10.5px] text-dim">Global coverage by GDELT Context 2.0 · results retain publisher links</span>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-3.5 lg:flex-row lg:items-end">
          <form onSubmit={runSearch} className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(180px,1fr)_128px_minmax(150px,190px)_auto]">
            <Field label="Search coverage" htmlFor="news-query" hint="Keyword or GDELT query">
              <div className="relative">
                <Input
                  id="news-query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder='e.g. "energy security"'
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
            <Field label="Country" htmlFor="news-country" hint="ISO-2 code">
              <Input id="news-country" value={country} onChange={(event) => setCountry(event.target.value)} placeholder="DE" maxLength={2} autoComplete="off" />
            </Field>
            <Field label="Domain" htmlFor="news-domain" hint="Publisher domain">
              <Input id="news-domain" value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="reuters.com" autoComplete="off" />
            </Field>
            <Button type="submit" variant="primary" icon={<Search className="size-3.5" aria-hidden />} className="sm:col-span-2 lg:col-span-1">
              Search
            </Button>
            {inputError ? <p role="alert" className="text-[11px] text-danger sm:col-span-2 lg:col-span-4">{inputError}</p> : null}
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
            <span className="hidden items-center gap-1.5 text-[10.5px] text-dim lg:inline-flex lg:pb-2"><Filter className="size-3.5" aria-hidden />Filters apply on search</span>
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
            subtitle={`${providerQuery || 'world'} · ${TOPICS.find((item) => item.id === topic)?.label ?? 'All coverage'} · last ${timespan}`}
            action={<Badge tone="neutral">{news.data?.length ?? 0} results</Badge>}
          />
          <div className="min-h-64 flex-1 divide-y divide-line">
            {news.status === 'loading' ? <LoadingState label="Searching GDELT coverage" rows={4} /> : null}
            {news.error ? <ErrorState code={news.error.code} description={news.error.message} onRetry={news.refresh} /> : null}
            {news.warning ? <p className="m-3 rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-[11px] text-warn">Showing cached results because the latest request failed: {news.warning}</p> : null}
            {news.status === 'ready' && news.data?.length === 0 ? (
              <EmptyState title="No articles matched this search" description="Try broader keywords, remove a country or domain filter, or widen the time window." />
            ) : null}
            {news.data?.map((article) => (
              <article key={`${article.url}-${article.seenAt}`} className="space-y-2 px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-dim">
                  <span>{article.domain}</span>
                  {article.country ? <><span aria-hidden>·</span><span>{article.country}</span></> : null}
                  {article.language ? <><span aria-hidden>·</span><span>{article.language}</span></> : null}
                  <time className="ml-auto" dateTime={article.seenAt ? `${article.seenAt.slice(0, 4)}-${article.seenAt.slice(4, 6)}-${article.seenAt.slice(6, 8)}T${article.seenAt.slice(9, 11)}:${article.seenAt.slice(11, 13)}:${article.seenAt.slice(13, 15)}Z` : undefined}>
                    {formatSeenAt(article.seenAt)}
                  </time>
                </div>
                <a href={article.url} target="_blank" rel="noreferrer" className="block text-[13px] font-medium leading-snug text-ink hover:text-accent-strong">
                  {article.title}
                </a>
                {article.context ? <p className="text-[11.5px] leading-relaxed text-muted">{article.context}</p> : null}
              </article>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
            <SourceMeta provider="GDELT Context 2.0" fetchedAt={news.fetchedAt} stale={news.stale} demo={news.demo} note={news.demo ? 'built-in demo dataset' : '10 min memory cache'} />
            <span className="text-[10.5px] text-dim">Discovery by GDELT Project · matching sentences only</span>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Ingestion rules" subtitle="How this feed will behave" />
            <ul className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
              <li>Requests from this page are spaced at least five seconds apart.</li>
              <li>Results are cached in this browser for ten minutes; old results are labelled stale.</li>
              <li>Rate limits (HTTP 429) are shown as a temporary limit, not an empty world.</li>
              <li>Every headline links to the publisher's page and shows its domain.</li>
              <li>GDELT supplies matching sentences, not full article text.</li>
            </ul>
          </Card>

          <Card>
            <CardHeader title="Active filters" subtitle="Applied to this GDELT query" />
            <ul className="divide-y divide-line text-[11px]">
              {[
                ['Topic', TOPICS.find((item) => item.id === topic)?.label ?? 'All coverage'],
                ['Country', submittedCountry || 'Any'],
                ['Domain', submittedDomain || 'Any'],
                ['Window', timespan],
              ].map(([label, body]) => (
                <li key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-muted">{label}</span>
                  <span className="text-right text-[10.5px] text-dim">{body}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-dim">
              Search and topic changes run a new provider query. Country uses a two-letter ISO code; domain accepts a host name.
            </div>
          </Card>
        </aside>
      </div>
    </Page>
  );
}
