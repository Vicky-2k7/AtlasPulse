import { useCallback, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { getDailyBriefing } from '@/features/intelligence/engine';
import type { DailyBriefing as DailyBriefingData } from '@/features/intelligence/types';
import { cn } from '@/lib/cn';

/**
 * Daily Briefing. It uses the same AtlasPulse Intelligence service boundary as
 * the assistant. Without a configured server model it shows a clearly labelled
 * demonstration briefing built from the demo dataset.
 */
export function DailyBriefing({ compact = false, className }: { compact?: boolean; className?: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [briefing, setBriefing] = useState<DailyBriefingData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((): (() => void) => {
    let cancelled = false;
    getDailyBriefing().then(
      (result) => {
        if (cancelled) return;
        setBriefing(result);
        setStatus('ready');
      },
      (cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'The daily briefing could not be loaded.');
        setStatus('error');
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => load(), [load]);

  if (status === 'loading') {
    return (
      <div className={className}>
        <LoadingState label="Preparing daily briefing" rows={compact ? 3 : 4} />
      </div>
    );
  }

  if (status === 'error' || !briefing) {
    return (
      <div className={className}>
        <ErrorState
          title="Daily briefing did not load"
          description={error ?? 'The intelligence service did not answer.'}
          onRetry={() => {
            setStatus('loading');
            setError(null);
            load();
          }}
        />
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', compact ? 'p-4' : 'p-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-accent-strong">
          <Sparkles className="size-3.5" aria-hidden />
          {briefing.title}
        </span>
        <Badge tone={briefing.mode === 'demo' ? 'accent' : 'ok'} dot>
          {briefing.mode === 'demo' ? 'Demonstration briefing' : 'Live briefing'}
        </Badge>
      </div>
      <p className="text-[12px] leading-relaxed text-ink">{briefing.summary}</p>
      <ul className={cn('grid gap-2', compact ? 'grid-cols-1' : 'sm:grid-cols-2')}>
        {briefing.sections.map((section) => (
          <li key={section.title} className="rounded-md border border-line bg-surface-2/40 px-3 py-2">
            <div className="ap-telemetry-label">{section.title}</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{section.body}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-1.5">
        {briefing.sources.map((item) => (
          <Badge key={item.id} tone="neutral">
            {item.label} · {item.provider}
          </Badge>
        ))}
      </div>
      <p className="text-[10.5px] leading-relaxed text-dim">{briefing.disclaimer}</p>
    </div>
  );
}
