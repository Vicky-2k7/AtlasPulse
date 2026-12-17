import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { MobileNav } from '@/components/layout/MobileNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { usePreferences } from '@/features/preferences/usePreferences';

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { preferences } = usePreferences();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <div className="relative min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-md focus:border focus:border-accent focus:bg-elev focus:px-3 focus:py-2 focus:text-[12px] focus:text-ink"
      >
        Skip to content
      </a>

      <Sidebar />
      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="relative z-10 lg:pl-[248px]">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        {preferences.demoMode ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-accent/25 bg-accent-soft px-3 py-1.5 text-center text-[11px] text-accent-strong"
          >
            <FlaskConical className="size-3.5 shrink-0" aria-hidden />
            Demo mode is on. All data on this page is sample data from the built-in demo dataset, not live provider data.
          </div>
        ) : null}
        <main id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
