import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
  className,
}: {
  eyebrow?: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('relative flex flex-col gap-4 border-b border-line pb-5', className)}>
      <span
        className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-accent/60 via-line-strong to-transparent"
        aria-hidden
      />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          {eyebrow ? (
            <div className="mb-2.5 flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-accent-strong/90 uppercase">
              {eyebrow}
            </div>
          ) : null}
          <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.03em] text-ink sm:text-[30px]">{title}</h1>
          {description ? (
            <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {meta ? <div className="flex flex-wrap items-center gap-2">{meta}</div> : null}
    </header>
  );
}

export function Section({
  title,
  description,
  action,
  children,
  className,
  id,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn('space-y-3', className)} aria-label={title}>
      {title ? (
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[13.5px] font-semibold tracking-[-0.005em] text-ink">{title}</h2>
            {description ? <p className="mt-0.5 text-[11.5px] text-dim">{description}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Page-level wrapper that keeps gutters and rhythm identical on every route. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8', className)}>
      {children}
    </div>
  );
}
