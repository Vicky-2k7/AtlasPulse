import { Link } from 'react-router-dom';
import { LEGAL_LINKS } from '@/data/nav';

export function Footer() {
  return (
    <footer className="mt-10 border-t border-line px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-[11px] leading-relaxed text-dim">
          AtlasPulse names the provider on every data panel. Public-source results include their fetch time;
          unavailable and credentialed sources remain clearly labelled.
        </p>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-dim">
          {LEGAL_LINKS.map((link) => (
            <Link key={link.to} to={link.to} className="transition-colors hover:text-muted">
              {link.label}
            </Link>
          ))}
          <span className="ap-numeric text-dim/70">v0.3.0 · Local prototype</span>
        </div>
      </div>
    </footer>
  );
}
