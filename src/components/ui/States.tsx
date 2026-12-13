import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, Loader2, PlugZap, RotateCw } from 'lucide-react';
import { Badge, type Tone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

/** The five states every data region must handle. */
export type PanelState = 'loading' | 'ready' | 'empty' | 'error' | 'not_configured';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded bg-surface-2',
        'after:absolute after:inset-0 after:-translate-x-full after:animate-[ap-shimmer_1.6s_infinite]',
        'after:bg-gradient-to-r after:from-transparent after:via-white/[0.045] after:to-transparent',
        className,
      )}
      aria-hidden
    />
  );
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)} aria-hidden>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className={cn('h-3', index === lines - 1 ? 'w-2/3' : index % 2 === 0 ? 'w-full' : 'w-[88%]')}
        />
      ))}
    </div>
  );
}

export function LoadingState({ label = 'Loading', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="space-y-3 p-4" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-[11.5px] text-dim">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
        {label}
      </div>
      <SkeletonText lines={rows} />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-10 text-center', className)}>
      <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-line bg-surface-2 text-dim">
        {icon ?? <Inbox className="size-[18px]" aria-hidden />}
      </div>
      <p className="text-[13px] font-medium text-ink">{title}</p>
      {description ? (
        <p className="mt-1 max-w-[42ch] text-[11.5px] leading-relaxed text-dim">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'This source did not answer',
  description,
  code,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  code?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-10 text-center', className)}>
      <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-danger/30 bg-danger/10 text-danger">
        <AlertTriangle className="size-[18px]" aria-hidden />
      </div>
      <p className="text-[13px] font-medium text-ink">{title}</p>
      <p className="mt-1 max-w-[44ch] text-[11.5px] leading-relaxed text-dim">
        {description ?? 'The request failed. AtlasPulse shows no replacement data.'}
      </p>
      {code ? (
        <code className="ap-numeric mt-2 rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-dim">
          {code}
        </code>
      ) : null}
      {onRetry ? (
        <Button
          size="sm"
          className="mt-4"
          variant="secondary"
          icon={<RotateCw className="size-3.5" aria-hidden />}
          onClick={onRetry}
        >
          Retry
        </Button>
      ) : null}
    </div>
  );
}

/**
 * The honest default state before a provider is wired in (Phase 3).
 * It never shows sample numbers.
 */
export function NotConnectedState({
  provider,
  feature,
  phase = 'Phase 3',
  note,
  className,
  compact = false,
}: {
  provider: string;
  feature: string;
  phase?: string;
  note?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'px-4 py-7' : 'px-6 py-10',
        className,
      )}
    >
      <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-accent/25 bg-accent-soft text-accent-strong">
        <PlugZap className="size-[18px]" aria-hidden />
      </div>
      <p className="text-[13px] font-medium text-ink">{feature} source not connected</p>
      <p className="mt-1 max-w-[46ch] text-[11.5px] leading-relaxed text-dim">
        {note ?? `No fabricated data is shown. This panel becomes live when ${provider} is connected in ${phase}.`}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
        <Badge tone="neutral">{provider}</Badge>
        <Badge tone="accent" dot>
          {phase}
        </Badge>
      </div>
    </div>
  );
}

export function StateBadge({ state }: { state: PanelState }) {
  const map: Record<PanelState, { label: string; tone: Tone }> = {
    loading: { label: 'Loading', tone: 'info' },
    ready: { label: 'Live', tone: 'ok' },
    empty: { label: 'No results', tone: 'neutral' },
    error: { label: 'Source error', tone: 'danger' },
    not_configured: { label: 'Not connected', tone: 'warn' },
  };
  const entry = map[state];
  return (
    <Badge tone={entry.tone} dot>
      {entry.label}
    </Badge>
  );
}
