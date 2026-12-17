import { Clock, Database } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { DASH, formatDateTime, formatRelative } from '@/lib/format';

/**
 * Provenance line. Every data region carries one so a reader can see the
 * provider and how old the data is. A null timestamp is shown as "not fetched",
 * never as "just now".
 */
export function SourceMeta({
  provider,
  fetchedAt,
  stale = false,
  demo = false,
  note,
  className,
  showIcon = true,
}: {
  provider: string;
  fetchedAt?: Date | number | null;
  stale?: boolean;
  demo?: boolean;
  note?: string;
  className?: string;
  showIcon?: boolean;
}) {
  const time = fetchedAt ?? null;
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-dim',
        className,
      )}
    >
      {showIcon ? <Database className="size-3 shrink-0" aria-hidden /> : null}
      <span className="text-muted">{provider}</span>
      <span className="text-line-strong" aria-hidden>
        |
      </span>
      <span className="inline-flex items-center gap-1">
        <Clock className="size-3" aria-hidden />
        {time ? (
          <time title={formatDateTime(time)} dateTime={new Date(time).toISOString()}>
            {formatRelative(time)}
          </time>
        ) : (
          <span>not fetched yet</span>
        )}
      </span>
      {stale ? (
        <Badge tone="warn" dot className="py-0">
          Stale
        </Badge>
      ) : null}
      {demo ? (
        <Badge tone="accent" dot className="py-0">
          Demo
        </Badge>
      ) : null}
      {note ? <span className="text-dim/90">{note}</span> : null}
    </div>
  );
}

/** A metric slot that refuses to invent a number. */
export function Metric({
  label,
  value,
  unit,
  hint,
  tone = 'default',
  className,
}: {
  label: string;
  value: string | number | null | undefined;
  unit?: string;
  hint?: string;
  tone?: 'default' | 'accent' | 'warn' | 'danger';
  className?: string;
}) {
  const unknown =
    value === null ||
    value === undefined ||
    (typeof value === 'number' && !Number.isFinite(value)) ||
    (typeof value === 'string' && value.trim() === '');
  const display = unknown ? DASH : String(value);
  const toneClass =
    tone === 'accent'
      ? 'text-accent-strong'
      : tone === 'warn'
        ? 'text-warn'
        : tone === 'danger'
          ? 'text-danger'
          : 'text-ink';
  return (
    <div className={cn('min-w-0', className)}>
      <div className="text-[10.5px] font-medium tracking-[0.08em] text-dim uppercase">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className={cn('ap-numeric text-[20px] leading-none', unknown ? 'text-dim' : toneClass)}>
          {display}
        </span>
        {unit && !unknown ? <span className="text-[11px] text-dim">{unit}</span> : null}
      </div>
      {hint ? <div className="mt-1.5 truncate text-[10.5px] text-dim">{hint}</div> : null}
    </div>
  );
}
