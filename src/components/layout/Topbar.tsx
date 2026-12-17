import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu, Moon, Search, Sun, UserRound } from 'lucide-react';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/Button';
import { Kbd } from '@/components/ui/Kbd';
import { findNavItem } from '@/data/nav';
import { useClock } from '@/hooks/useClock';
import { usePreferences } from '@/features/preferences/usePreferences';
import { useTheme } from '@/theme/ThemeProvider';

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const location = useLocation();
  const { resolved, toggle } = useTheme();
  const { preferences } = usePreferences();
  const [searchOpen, setSearchOpen] = useState(false);
  const current = findNavItem(location.pathname);
  const now = useClock();
  const istLabel = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(now);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable === true;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (event.key === '/' && !typing && !searchOpen) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-bg/55 px-3 backdrop-blur-xl sm:px-5">
        <IconButton label="Open navigation" className="lg:hidden" onClick={onOpenMenu}>
          <Menu className="size-[18px]" aria-hidden />
        </IconButton>

        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden text-[10.5px] tracking-[0.1em] text-dim uppercase sm:inline">AtlasPulse</span>
          <span className="hidden text-line-strong sm:inline" aria-hidden>
            /
          </span>
          <span className="truncate text-[12.5px] font-medium text-ink">
            {current?.label ?? (location.pathname === '/' ? 'Landing' : 'Page')}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          {preferences.demoMode ? (
            <Badge tone="accent" dot className="hidden sm:inline-flex">
              Demo mode
            </Badge>
          ) : null}
          <span className="ap-numeric mr-2 hidden items-center gap-1.5 text-[10.5px] text-dim lg:inline-flex" title="Indian Standard Time">
            <span className="size-1.5 rounded-full bg-ok/80" aria-hidden />
            {istLabel} IST
          </span>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="group hidden h-8 w-[230px] items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-left transition-colors hover:border-accent/40 md:flex"
            aria-label="Open global search"
          >
            <Search className="size-3.5 text-dim" aria-hidden />
            <span className="flex-1 text-[11.5px] text-dim">Search AtlasPulse</span>
            <Kbd>⌘K</Kbd>
          </button>

          <IconButton label="Search" className="md:hidden" onClick={() => setSearchOpen(true)}>
            <Search className="size-[17px]" aria-hidden />
          </IconButton>

          <IconButton
            label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={toggle}
          >
            {resolved === 'dark' ? <Sun className="size-[17px]" aria-hidden /> : <Moon className="size-[17px]" aria-hidden />}
          </IconButton>

          <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden />

          <NavLink
            to="/profile"
            className="flex items-center gap-2 rounded-md border border-line bg-surface px-2 py-1.5 transition-colors hover:border-line-strong"
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
              <UserRound className="size-3" aria-hidden />
            </span>
            <span className="hidden text-[11.5px] text-muted sm:inline">Local session</span>
          </NavLink>
        </div>
      </header>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
