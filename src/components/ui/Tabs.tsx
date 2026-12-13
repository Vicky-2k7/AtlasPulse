import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export function Tabs({
  items,
  value,
  onChange,
  className,
  size = 'md',
}: {
  items: readonly TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const baseId = useId();
  return (
    <div
      role="tablist"
      aria-label="Sections"
      className={cn('ap-no-scrollbar flex gap-1 overflow-x-auto', className)}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            id={`${baseId}-${item.id}`}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative shrink-0 rounded-md font-medium transition-colors duration-150',
              size === 'sm' ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3 py-2 text-[12.5px]',
              selected
                ? 'bg-surface-2 text-ink'
                : 'text-dim hover:bg-surface-2/60 hover:text-muted',
            )}
          >
            {item.label}
            {typeof item.count === 'number' ? (
              <span className="ap-numeric ml-1.5 text-[10px] text-dim">{item.count}</span>
            ) : null}
            {selected ? (
              <span className="absolute inset-x-2 -bottom-px h-px bg-accent" aria-hidden />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: readonly { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('inline-flex rounded-md border border-line bg-elev p-0.5', className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-[11.5px] font-medium transition-colors',
              active ? 'bg-surface-2 text-ink shadow-[0_1px_0_rgb(255_255_255_/_0.05)_inset]' : 'text-dim hover:text-muted',
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
