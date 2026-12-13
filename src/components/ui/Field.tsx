import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const control =
  'w-full rounded-md border border-line bg-elev text-[13px] text-ink placeholder:text-dim ' +
  'transition-colors duration-150 hover:border-line-strong focus:border-accent/60 ' +
  'focus:outline-none focus-visible:outline-none disabled:opacity-50';

export function Label({
  children,
  htmlFor,
  hint,
  className,
}: {
  children: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-baseline justify-between gap-2', className)}>
      <label htmlFor={htmlFor} className="text-[11.5px] font-medium tracking-[0.02em] text-muted">
        {children}
      </label>
      {hint ? <span className="text-[11px] text-dim">{hint}</span> : null}
    </div>
  );
}

/** Labelled form row. Pass the input's id to `htmlFor` so the label is associated. */
export function Field({
  label,
  htmlFor,
  hint,
  help,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  help?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor} hint={hint}>
        {label}
      </Label>
      {children}
      {help ? <p className="text-[11px] leading-relaxed text-dim">{help}</p> : null}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, 'h-9 px-3', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(control, 'h-9 cursor-pointer px-2.5 pr-8', className)} {...rest}>
      {children}
    </select>
  );
}

/** Search input with an optional trailing slot. */
export function SearchInput({
  className,
  trailing,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { trailing?: ReactNode }) {
  return (
    <div className={cn('relative', className)}>
      <input className={cn(control, 'h-10 pr-16 pl-9')} type="search" {...rest} />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim"
        aria-hidden
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.2-3.2" strokeLinecap="round" />
      </svg>
      {trailing ? <span className="absolute top-1/2 right-2.5 -translate-y-1/2">{trailing}</span> : null}
    </div>
  );
}

export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, 'min-h-24 resize-y p-3 leading-relaxed', className)} {...rest} />;
}
