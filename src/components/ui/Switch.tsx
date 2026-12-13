import { cn } from '@/lib/cn';

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  hideLabel = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  /** Render only the control; the label becomes its accessible name. */
  hideLabel?: boolean;
}) {
  if (hideLabel) {
    return (
      <SwitchControl
        checked={checked}
        onChange={onChange}
        label={label}
        disabled={disabled}
        {...(id ? { id } : {})}
      />
    );
  }

  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <label htmlFor={id} className="text-[12.5px] font-medium text-ink">
          {label}
        </label>
        {description ? <p className="mt-0.5 text-[11.5px] leading-relaxed text-dim">{description}</p> : null}
      </div>
      <SwitchControl
        checked={checked}
        onChange={onChange}
        label={label}
        disabled={disabled}
        {...(id ? { id } : {})}
      />
    </div>
  );
}

function SwitchControl({
  checked,
  onChange,
  label,
  disabled,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled: boolean;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-150',
        checked ? 'border-accent/50 bg-accent/80' : 'border-line-strong bg-surface-2',
        disabled && 'opacity-45',
      )}
    >
      <span
        className={cn(
          'absolute top-[2px] left-0 size-3.5 rounded-full transition-transform duration-150',
          checked ? 'translate-x-[19px] bg-accent-ink' : 'translate-x-[2px] bg-muted',
        )}
      />
    </button>
  );
}
