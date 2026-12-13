import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'relative rounded-lg border border-line bg-surface shadow-panel',
        'transition-colors duration-200',
        className,
      )}
      {...rest}
    />
  );
}

export function CardHeader({
  title,
  subtitle,
  icon,
  action,
  className,
  size = 'md',
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 border-b border-line',
        size === 'sm' ? 'px-3.5 py-2.5' : 'px-4 py-3.5',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {icon ? <span className="mt-0.5 text-dim">{icon}</span> : null}
        <div className="min-w-0">
          <h3 className={cn('truncate font-medium text-ink', size === 'sm' ? 'text-[12.5px]' : 'text-[13.5px]')}>
            {title}
          </h3>
          {subtitle ? <div className="mt-0.5 text-[11.5px] leading-snug text-dim">{subtitle}</div> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-1.5">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center justify-between gap-3 border-t border-line px-4 py-2.5', className)}
      {...rest}
    />
  );
}
