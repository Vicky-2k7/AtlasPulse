import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button';
import { Page } from '@/components/ui/Page';
import { ALL_NAV_ITEMS } from '@/data/nav';

export function NotFound() {
  return (
    <Page className="py-16">
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-lg border border-line bg-surface text-dim">
          <Compass className="size-5" aria-hidden />
        </div>
        <div className="ap-numeric mt-5 text-[11px] tracking-[0.16em] text-dim uppercase">Error 404</div>
        <h1 className="mt-2 text-[26px] font-semibold text-ink">That route is not on the map</h1>
        <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">
          The address does not match a page in this build. Every working route is listed below.
        </p>
        <Link to="/dashboard" className={buttonClasses('primary', 'md', 'mt-5')}>
          Go to the dashboard
        </Link>
        <ul className="mt-8 grid grid-cols-2 gap-1.5 text-left sm:grid-cols-3">
          {ALL_NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="block truncate rounded border border-line bg-surface px-2.5 py-2 text-[11.5px] text-muted transition-colors hover:border-line-strong hover:text-ink"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  );
}
