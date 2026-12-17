import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState, NotConnectedState, Skeleton, type PanelState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';
import type { WidgetMeta } from '@/features/dashboard/widgets';
import { usePreferences } from '@/features/preferences/usePreferences';
import { cn } from '@/lib/cn';

/**
 * A dashboard widget. Its state is explicit; unconfigured providers are shown
 * as such rather than filled with samples.
 */
export function WidgetBlock({
  widget,
  state = 'not_configured',
  children,
  footer,
  fetchedAt = null,
  stale = false,
  demo = false,
  onRetry,
  notConfiguredNote,
  route,
  className,
  showSource = true,
}: {
  widget: WidgetMeta;
  state?: PanelState;
  children?: ReactNode;
  footer?: ReactNode;
  fetchedAt?: Date | number | null;
  stale?: boolean;
  demo?: boolean;
  onRetry?: () => void;
  notConfiguredNote?: string;
  route?: string;
  className?: string;
  showSource?: boolean;
}) {
  const { preferences } = usePreferences();

  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader
        title={widget.title}
        subtitle={widget.description}
        icon={<widget.icon className="size-[15px]" aria-hidden />}
        action={
          route ? (
            <Link
              to={route}
              className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10.5px] text-dim transition-colors hover:text-ink"
            >
              Open
              <ArrowUpRight className="size-3" aria-hidden />
            </Link>
          ) : preferences.showPhaseBadges ? (
            <span className="text-[10px] text-dim">{widget.phase}</span>
          ) : null
        }
      />
      <div className="flex-1">
        {state === 'ready' ? children : null}
        {state === 'loading' ? <LoadingState label={`Loading ${widget.title.toLowerCase()}`} /> : null}
        {state === 'empty' ? (
          <EmptyState title="Nothing to show" description="The source answered with an empty result set." />
        ) : null}
        {state === 'error' ? (
          <ErrorState description={`${widget.provider} did not answer. No substitute data is shown.`} onRetry={onRetry} />
        ) : null}
        {state === 'not_configured' ? (
          <NotConnectedState provider={widget.provider} feature={widget.title} phase={widget.phase} note={notConfiguredNote} compact />
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2">
        {showSource ? (
          <SourceMeta provider={widget.provider} fetchedAt={fetchedAt} stale={stale} demo={demo} showIcon={false} />
        ) : (
          <span className="text-[10.5px] text-dim">Local to this device</span>
        )}
        {footer}
      </div>
    </Card>
  );
}

export function WidgetSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className={cn('h-3', index === rows - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}
