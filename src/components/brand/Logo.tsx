import { cn } from '@/lib/cn';

interface LogoMarkProps {
  size?: number;
  className?: string;
  title?: string;
}

/** Geometric globe plus signal line. Rendered inline so it follows the theme. */
export function LogoMark({ size = 32, className, title }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id="ap-mark-face" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ap-accent-soft)" />
          <stop offset="1" stopColor="transparent" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#ap-mark-face)" />
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="13"
        fill="none"
        stroke="var(--ap-accent)"
        strokeOpacity="0.42"
        strokeWidth="1.2"
      />
      <g fill="none" stroke="var(--ap-accent)" strokeOpacity="0.5" strokeWidth="1.1">
        <circle cx="24" cy="24" r="13.5" />
        <ellipse cx="24" cy="24" rx="6.2" ry="13.5" />
        <path d="M11.4 20.2h25.2M11.4 27.8h25.2M24 10.5v27" />
      </g>
      <path
        d="M8 25.4h6.4l2.6-5.6 3.4 11.2 3.2-8.2 2.6 4.4H40"
        fill="none"
        stroke="var(--ap-accent-strong)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="34.4" cy="15.6" r="2.5" fill="var(--ap-accent-strong)" />
    </svg>
  );
}

export function Logo({
  showWordmark = true,
  size = 30,
  subtitle,
  className,
}: {
  showWordmark?: boolean;
  size?: number;
  subtitle?: string;
  className?: string;
}) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark size={size} title="AtlasPulse" />
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
            Atlas<span className="text-accent">Pulse</span>
          </span>
          <span className="mt-1 text-[10px] font-medium tracking-[0.14em] text-dim uppercase">
            {subtitle ?? 'Global intelligence'}
          </span>
        </span>
      ) : null}
    </span>
  );
}
