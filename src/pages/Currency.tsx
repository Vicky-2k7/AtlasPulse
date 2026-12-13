import { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ChartFrame } from '@/components/ui/ChartFrame';
import { Field, Input, Select } from '@/components/ui/Field';
import { Page, PageHeader } from '@/components/ui/Page';
import { NotConnectedState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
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

export function Currency() {
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('EUR');
  const [to, setTo] = useState('USD');
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const value = Number.parseFloat(amount.replace(',', '.'));
    return Number.isFinite(value) ? value : null;
  }, [amount]);

  const validate = () => {
    if (parsed === null) {
      setError('Enter a number, for example 100 or 1500.50.');
      return;
    }
    if (parsed < 0) {
      setError('The amount cannot be negative.');
      return;
    }
    if (parsed > 1_000_000_000) {
      setError('The amount is too large for the converter.');
      return;
    }
    setError(null);
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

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
        description="Convert between currencies with daily reference rates. These are published reference rates, not tick-by-tick market prices, and the panel always shows the rate date."
        meta={
          <>
            <Badge tone="neutral">Frankfurter</Badge>
            <Badge tone="warn" dot>
              Rates not connected
            </Badge>
            <span className="text-[10.5px] text-dim">Daily reference rates · ECB data source</span>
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
                onChange={(event) => setAmount(event.target.value)}
                inputMode="decimal"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'currency-error' : undefined}
              />
            </Field>

            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <Field label="From" htmlFor="currency-from">
                <Select id="currency-from" value={from} onChange={(event) => setFrom(event.target.value)}>
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code} — {CURRENCY_NAMES[code] ?? code}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button
                variant="secondary"
                size="icon"
                onClick={swap}
                aria-label="Swap currencies"
                className="mb-0.5"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden />
              </Button>
              <Field label="To" htmlFor="currency-to">
                <Select id="currency-to" value={to} onChange={(event) => setTo(event.target.value)}>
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
              <Badge tone="warn" dot>
                No rate available
              </Badge>
            </div>
            <div className="ap-numeric mt-2 text-[26px] leading-none text-dim">
              —<span className="ml-1.5 text-[12px] text-dim">{to}</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-dim">
              {parsed !== null && !error
                ? `${formatNumber(parsed, 2)} ${from} converts when Frankfurter is connected in Phase 3. Until then, no rate is shown.`
                : 'Enter a valid amount to prepare the conversion.'}
            </p>
          </div>
          <div className="border-t border-line px-4 py-2.5">
            <SourceMeta provider="Frankfurter" fetchedAt={null} note="reference rate, published daily" />
          </div>
        </Card>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader title="Rate detail" subtitle={`${from} → ${to}`} />
              <div className="p-4">
                <NotConnectedState provider="Frankfurter" feature="Reference rate" compact />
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
            subtitle={`${from} against ${to}, daily`}
            state="not_configured"
            provider="Frankfurter"
            height={210}
          />

          <Card>
            <CardHeader title="Currency table" subtitle="Major pairs against your base" />
            <div className="p-4">
              <NotConnectedState provider="Frankfurter" feature="Comparison table" compact />
            </div>
            <div className="border-t border-line px-4 py-2.5">
              <SourceMeta provider="Frankfurter" fetchedAt={null} note="6 h cache" />
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
