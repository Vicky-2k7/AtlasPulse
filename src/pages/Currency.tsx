import { useCallback, useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Field, Input, Select } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import { SeriesChart } from '@/components/ui/SeriesChart';
import { getCurrencyHistory, getCurrencyRate, getCurrencyTable, type CurrencyRate } from '@/features/data/providers';
import { useProviderData } from '@/features/data/useProviderData';
import { formatNumber } from '@/lib/format';

/** ISO 4217 codes only. No rate values are stored in the client. */
const CURRENCIES = [
  'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY', 'INR',
  'BRL', 'MXN', 'ZAR', 'SEK', 'NOK', 'DKK', 'PLN', 'TRY', 'SGD', 'HKD',
  'KRW', 'THB', 'IDR', 'AED', 'SAR', 'ILS', 'CZK', 'HUF', 'RON', 'CLP',
] as const;

const CURRENCY_NAMES: Record<string, string> = {
  USD: 'US dollar', EUR: 'Euro', GBP: 'Pound sterling', JPY: 'Yen', CHF: 'Swiss franc',
  CAD: 'Canadian dollar', AUD: 'Australian dollar', NZD: 'New Zealand dollar', CNY: 'Yuan renminbi',
  INR: 'Indian rupee', BRL: 'Brazilian real', MXN: 'Mexican peso', ZAR: 'South African rand',
  SEK: 'Swedish krona', NOK: 'Norwegian krone', DKK: 'Danish krone', PLN: 'Polish zloty',
  TRY: 'Turkish lira', SGD: 'Singapore dollar', HKD: 'Hong Kong dollar', KRW: 'Won',
  THB: 'Baht', IDR: 'Rupiah', AED: 'UAE dirham', SAR: 'Saudi riyal', ILS: 'New shekel',
  CZK: 'Czech koruna', HUF: 'Forint', RON: 'Romanian leu', CLP: 'Chilean peso',
};

const TABLE_QUOTES = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY', 'INR', 'BRL', 'ZAR'] as const;

const RATE_COLUMNS: readonly Column<CurrencyRate>[] = [
  { key: 'quote', header: 'Currency', render: (row) => `${row.quote} · ${CURRENCY_NAMES[row.quote] ?? row.quote}` },
  { key: 'rate', header: 'Rate', render: (row) => formatNumber(row.rate, 5), align: 'right', mono: true },
  { key: 'date', header: 'Rate date', render: (row) => row.date, align: 'right', mono: true },
  { key: 'providers', header: 'Contributors', render: (row) => row.providers?.length ? `${row.providers.filter((provider) => !provider.excluded).length} of ${row.providers.length}` : 'Not reported' },
];

export function Currency() {
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('EUR');
  const [to, setTo] = useState('USD');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const rateKey = from === to ? null : `currency-rate:${from}:${to}`;
  const loadRate = useCallback((signal: AbortSignal) => getCurrencyRate(from, to, signal), [from, to]);
  const rate = useProviderData(rateKey, loadRate);
  const tableKey = `currency-table:${from}`;
  const loadTable = useCallback((signal: AbortSignal) => getCurrencyTable(from, TABLE_QUOTES, signal), [from]);
  const table = useProviderData(tableKey, loadTable);
  const historyKey = from === to ? null : `currency-history:${from}:${to}`;
  const loadHistory = useCallback((signal: AbortSignal) => getCurrencyHistory(from, to, 30, signal), [from, to]);
  const history = useProviderData(historyKey, loadHistory);

  const parsed = useMemo(() => {
    const normalized = amount.trim().replace(',', '.');
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return null;
    const value = Number(normalized);
    return Number.isFinite(value) ? value : null;
  }, [amount]);

  const validate = () => {
    if (parsed === null) {
      setSubmitted(false);
      setError(amount.trim().startsWith('-') ? 'The amount cannot be negative.' : 'Enter a number, for example 100 or 1500.50.');
      return;
    }
    if (parsed > 1_000_000_000) {
      setSubmitted(false);
      setError('The amount is too large for the converter.');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
    setSubmitted(false);
    setError(null);
  };

  const rateStatus = from === to ? 'Same currency' : rate.status === 'ready' ? (rate.demo ? 'Demo rate' : rate.stale ? 'Stale rate' : 'Rate available') : rate.status === 'error' ? 'Source error' : 'Loading rate';
  const resultValue = from === to ? parsed : rate.data && parsed !== null ? parsed * rate.data.rate : null;
  const historyPoints = (history.data ?? []).map((item) => item.rate);
  const historyLabels = (history.data ?? []).map((item) => item.date.slice(5));

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <ArrowLeftRight className="size-3.5" aria-hidden />
            Explore · Currency
          </>
        }
        title="Currency converter"
        description="Convert using Frankfurter's daily blend of official reference rates. These are not tick-by-tick market prices; each view shows the rate date and contributor details."
        meta={
          <>
            <Badge tone="neutral">Frankfurter</Badge>
            <Badge tone={rate.status === 'ready' ? (rate.demo ? 'accent' : rate.stale ? 'warn' : 'ok') : rate.status === 'error' ? 'danger' : 'warn'} dot>
              {rateStatus}
            </Badge>
            {rate.demo ? <Badge tone="accent" dot>Demo dataset</Badge> : null}
            <span className="text-[10.5px] text-dim">Daily blended reference rates · official providers listed below</span>
          </>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[420px_1fr]">
        <Card>
          <CardHeader
            title="Convert"
            subtitle="Amount, base and quote"
            icon={<ArrowLeftRight className="size-[15px]" aria-hidden />}
          />
          <form
            className="space-y-3.5 p-4"
            onSubmit={(event) => {
              event.preventDefault();
              validate();
            }}
          >
            <Field label="Amount" htmlFor="currency-amount" hint={from}>
              <Input
                id="currency-amount"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError(null);
                  setSubmitted(false);
                }}
                inputMode="decimal"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'currency-error' : undefined}
              />
            </Field>

            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <Field label="From" htmlFor="currency-from">
                <Select id="currency-from" value={from} onChange={(event) => { setFrom(event.target.value); setSubmitted(false); setError(null); }}>
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code} — {CURRENCY_NAMES[code] ?? code}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={swap}
                aria-label="Swap currencies"
                className="mb-0.5"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden />
              </Button>
              <Field label="To" htmlFor="currency-to">
                <Select id="currency-to" value={to} onChange={(event) => { setTo(event.target.value); setSubmitted(false); setError(null); }}>
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code} — {CURRENCY_NAMES[code] ?? code}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            {error ? (
              <p id="currency-error" role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[11.5px] text-danger">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="primary" className="w-full" icon={<ArrowRight className="size-3.5" aria-hidden />}>
              Convert
            </Button>
          </form>

          <div className="border-t border-line px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10.5px] tracking-[0.08em] text-dim uppercase">Result</span>
              <Badge tone={from === to ? 'accent' : rate.status === 'ready' ? (rate.stale ? 'warn' : 'ok') : rate.status === 'error' ? 'danger' : 'warn'} dot>
                {from === to ? 'Same currency' : rateStatus}
              </Badge>
            </div>
            <div className={`ap-numeric mt-2 text-[26px] leading-none ${submitted && resultValue !== null ? 'text-ink' : 'text-dim'}`}>
              {submitted && resultValue !== null ? formatNumber(resultValue, 2) : '—'}
              <span className="ml-1.5 text-[12px] text-dim">{to}</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-dim">
              {submitted && resultValue !== null
                ? from === to
                  ? 'Both sides use the same currency, so the amount is unchanged.'
                  : rate.data
                    ? `${formatNumber(parsed ?? 0, 2)} ${from} × ${formatNumber(rate.data.rate, 5)} ${to} per ${from}. Reference rate dated ${rate.data.date}.`
                    : 'The reference rate is not available, so no converted amount is shown.'
                : 'Enter an amount and convert to calculate using the available reference rate.'}
            </p>
          </div>
          <div className="border-t border-line px-4 py-2.5">
            <SourceMeta provider="Frankfurter v2" fetchedAt={rate.fetchedAt} stale={rate.stale} demo={rate.demo} note={rate.demo ? 'built-in demo dataset' : 'blended official-source rate · contributors below'} />
          </div>
        </Card>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader title="Rate detail" subtitle={`${from} → ${to}`} />
              <div className="p-4">
                {from === to ? <p className="text-[12px] text-muted">1 {from} = 1 {to}</p> : null}
                {rate.status === 'loading' ? <LoadingState label="Fetching reference rate" rows={2} /> : null}
                {rate.error ? <ErrorState code={rate.error.code} description={rate.error.message} onRetry={rate.refresh} /> : null}
                {rate.warning ? <p className="mb-3 rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-[11px] text-warn">Showing the last cached rate: {rate.warning}</p> : null}
                {rate.data ? (
                  <div className="space-y-2">
                    <p className="ap-numeric text-[18px] text-ink">1 {rate.data.base} = {formatNumber(rate.data.rate, 5)} {rate.data.quote}</p>
                    <p className="text-[10.5px] text-dim">Provider rate date: {rate.data.date}</p>
                    {rate.data.providers?.length ? (
                      <details className="rounded border border-line bg-surface px-3 py-2 text-[10.5px] text-muted">
                        <summary className="cursor-pointer">Rate contributors ({rate.data.providers.filter((provider) => !provider.excluded).length})</summary>
                        <p className="mt-2 text-dim">Frankfurter blends inputs from official sources. Excluded observations are shown for transparency.</p>
                        <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto">
                          {rate.data.providers.map((provider) => (
                            <li key={`${provider.key}-${provider.date}`} className="flex justify-between gap-2">
                              <span>{provider.key}{provider.excluded ? ' · excluded from blend' : ''}</span>
                              <span className="ap-numeric text-dim">{provider.date}</span>
                            </li>
                          ))}
                        </ul>
                        <a href="https://frankfurter.dev/providers/" target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-accent-strong hover:text-accent">Provider key directory</a>
                      </details>
                    ) : <p className="text-[10.5px] text-dim">Frankfurter did not report provider details for this rate.</p>}
                  </div>
                ) : null}
              </div>
            </Card>
            <Card>
              <CardHeader title="Rate freshness" subtitle="How to read the number" />
              <ul className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
                <li className="flex gap-2">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-dim" aria-hidden />
                  Rates are published on working days, so weekend values carry Friday's date.
                </li>
                <li className="flex gap-2">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-dim" aria-hidden />
                  The date shown belongs to the provider, never to the browser clock.
                </li>
                <li className="flex gap-2">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-dim" aria-hidden />
                  Cached for six hours. Stale rates are labelled, never shown as current.
                </li>
              </ul>
            </Card>
          </div>

          <ChartFrame
            title="Thirty-day reference series"
            subtitle={`${from} against ${to}, daily · blended official-source rates from Frankfurter`}
            state={history.status === 'loading' ? 'loading' : history.error ? 'error' : historyPoints.length ? 'ready' : 'empty'}
            provider="Frankfurter"
            fetchedAt={history.fetchedAt}
            demo={history.demo}
            height={210}
            onRetry={history.refresh}
          >
            {historyPoints.length ? (
              <SeriesChart
                ariaLabel={`Thirty-day ${from} to ${to} reference exchange rate`}
                series={[{ label: `${to} per ${from}`, values: historyPoints }]}
                labels={historyLabels}
              />
            ) : null}
          </ChartFrame>

          <Card>
            <CardHeader title="Currency table" subtitle="Major pairs against your base" />
            <div className="p-4">
              {table.status === 'loading' ? <LoadingState label="Fetching reference rates" rows={3} /> : null}
              {table.error ? <ErrorState code={table.error.code} description={table.error.message} onRetry={table.refresh} /> : null}
              {table.data && table.data.length > 0 ? <DataTable columns={RATE_COLUMNS} rows={table.data} rowKey={(row) => `${row.base}-${row.quote}`} caption={`Major reference rates against ${from}`} /> : null}
              {table.status === 'ready' && table.data?.length === 0 ? <EmptyState title="No rates returned" description="Frankfurter returned no reference rates for this base currency." /> : null}
            </div>
            <div className="border-t border-line px-4 py-2.5">
              <SourceMeta provider="Frankfurter" fetchedAt={table.fetchedAt} stale={table.stale} demo={table.demo} note={table.demo ? 'built-in demo dataset' : '6 h memory cache'} />
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
