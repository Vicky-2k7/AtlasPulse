import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { IconButton } from '@/components/ui/Button';
import { LEGAL_LINKS, NAV_GROUPS } from '@/data/nav';
import { cn } from '@/lib/cn';

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-black/60 ap-fade-in" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className="relative flex h-full w-[86%] max-w-[320px] flex-col border-r border-line bg-elev/95 backdrop-blur-xl ap-rise"
      >
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <Logo />
          <IconButton label="Close navigation" onClick={onClose}>
            <X className="size-[18px]" aria-hidden />
          </IconButton>
        </div>

        <nav className="ap-no-scrollbar flex-1 overflow-y-auto px-2.5 py-4">
          {NAV_GROUPS.map((group, index) => (
            <div key={group.id} className={cn(index > 0 && 'mt-5')}>
              <div className="px-2 pb-1.5 text-[9.5px] font-semibold tracking-[0.16em] text-dim uppercase">
                {group.label}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] transition-colors',
                          isActive ? 'bg-surface-2 text-ink' : 'text-muted hover:bg-surface-2/60 hover:text-ink',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <item.icon
                            className={cn('size-4 shrink-0', isActive ? 'text-accent' : 'text-dim')}
                            aria-hidden
                          />
                          <span className="flex-1">{item.label}</span>
                          {item.badge ? (
                            <span className="rounded border border-line bg-surface px-1 py-px text-[9px] tracking-[0.04em] text-dim uppercase">
                              {item.badge}
                            </span>
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-3 border-t border-line px-4 py-3">
          {LEGAL_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onClose}
              className="text-[11px] text-dim hover:text-muted"
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
}
