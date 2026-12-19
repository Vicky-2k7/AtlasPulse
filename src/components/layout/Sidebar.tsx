import { NavLink } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { NAV_GROUPS } from '@/data/nav';
import { cn } from '@/lib/cn';

export function Sidebar() {
  return (
    <aside
      className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-elev/70 backdrop-blur-xl lg:flex"
      aria-label="Main navigation"
    >
      <div className="flex h-14 items-center border-b border-line px-4">
        <NavLink to="/" className="rounded" aria-label="AtlasPulse home">
          <Logo />
        </NavLink>
      </div>

      <nav className="ap-no-scrollbar flex-1 overflow-y-auto px-2.5 py-4">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.id} className={cn(groupIndex > 0 && 'mt-5')}>
            <div className="px-2 pb-1.5 text-[9.5px] font-semibold tracking-[0.16em] text-dim uppercase">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-2.5 rounded-md px-2 py-[7px] text-[12.5px] transition-colors',
                        isActive
                          ? 'border border-accent/20 bg-accent-soft text-ink'
                          : 'border border-transparent text-muted hover:bg-surface-2/50 hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            'absolute top-1.5 bottom-1.5 -left-2.5 w-[2px] rounded-r',
                            isActive ? 'bg-accent shadow-[0_0_10px_var(--ap-accent)]' : 'bg-transparent',
                          )}
                          aria-hidden
                        />
                        <item.icon
                          className={cn('size-[15px] shrink-0', isActive ? 'text-accent' : 'text-dim')}
                          aria-hidden
                        />
                        <span className="flex-1 truncate">{item.label}</span>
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

      <div className="border-t border-line p-3">
        <div className="ap-glass rounded-md border border-line p-3">
          <div className="flex items-center justify-between text-[10px] tracking-[0.08em] text-dim uppercase">
            <span>Build stage</span>
            <span className="ap-numeric text-accent">8 feeds</span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-snug text-muted">
            Public feeds are live. Demo mode covers offline use. OpenAQ station readings need a server key.
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full w-[88%] rounded-full bg-accent" />
          </div>
        </div>
      </div>
    </aside>
  );
}
