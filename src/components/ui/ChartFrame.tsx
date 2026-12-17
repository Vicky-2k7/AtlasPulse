import type { ReactNode } from 'react';
import { BarChart3 } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { SourceMeta } from '@/components/ui/Provenance';
import { EmptyState, ErrorState, LoadingState, NotConnectedState, type PanelState } from '@/components/ui/States';
import { cn } from '@/lib/cn';

/**
 * Chart container that handles all data states. When a source is not connected
 * it shows a labelled grid frame, not a decorative fake series.
 */
export function ChartFrame({
  title,
  subtitle,
  state,
  provider,
  fetchedAt,
  demo = false,
  height = 220,
  children,
  footer,
  action,
  className,
  emptyTitle = 'No points in this range',
  emptyDescription = 'Change the filters, or widen the time window.',
  onRetry,
}: {
  title: string;
  subtitle?: string;
  state: PanelState;
  provider: string;
  fetchedAt?: Date | number | null;
  demo?: boolean;
  height?: number;
  children?: ReactNode;
  footer?: ReactNode;
  action?: ReactNode;
  className?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <div className="relative flex-1">
        {state === 'ready' ? (
          <div style={{ height }} className="w-full">
            {children}
          </div>
        ) : null}

        {state === 'loading' ? <LoadingState label="Fetching series" rows={4} /> : null}

        {state === 'not_configured' ? (
          <div style={{ minHeight: height }} className="relative">
            <ChartGrid height={height} />
            <div className="absolute inset-0 flex items-center justify-center">
              <NotConnectedState provider={provider} feature={title} compact className="bg-transparent" />
            </div>
          </div>
        ) : null}

        {state === 'empty' ? (
          <div style={{ minHeight: height }} className="flex items-center justify-center">
            <EmptyState icon={<BarChart3 className="size-[18px]" aria-hidden />} title={emptyTitle} description={emptyDescription} />
          </div>
        ) : null}

        {state === 'error' ? (
          <div style={{ minHeight: height }} className="flex items-center justify-center">
            <ErrorState description={`${provider} did not return data. No substitute series is drawn.`} onRetry={onRetry} />
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
        <SourceMeta provider={provider} fetchedAt={fetchedAt ?? null} demo={demo} />
        {footer}
      </div>
    </Card>
  );
}

export function ChartGrid({ height }: { height: number }) {
  return (
    <div className="ap-grid-bg absolute inset-0 opacity-60" style={{ height }} aria-hidden>
      <div className="flex h-full flex-col justify-between px-4 py-5">
        {[0, 1, 2, 3].map((line) => (
          <div key={line} className="h-px w-full bg-line/70" />
        ))}
      </div>
    </div>
  );
}
