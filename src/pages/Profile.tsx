import { Link } from 'react-router-dom';
import { Download, KeyRound, LogIn, ShieldAlert, Trash2, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { useSavedLocations } from '@/features/saved/useSavedLocations';
import { useRecentSearches } from '@/features/search/useRecentSearches';
import { useTheme } from '@/theme/ThemeProvider';
import { formatDateTime } from '@/lib/format';

export function Profile() {
  const { locations } = useSavedLocations();
  const { recent } = useRecentSearches();
  const { theme, resolved } = useTheme();

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <UserRound className="size-3.5" aria-hidden />
            Account · Profile
          </>
        }
        title="Profile"
        description="Your local profile and stored data. AtlasPulse has no account or sign-in service in this build."
        meta={
          <>
            <Badge tone="warn" dot>
              Not signed in
            </Badge>
            <Badge tone="neutral">Local session only</Badge>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Identity" subtitle="Delegated sign-in, no passwords stored" />
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <div className="flex size-14 items-center justify-center rounded-lg border border-line bg-surface-2 text-dim">
                <UserRound className="size-6" aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-medium text-ink">No account connected</div>
                <p className="mt-1 max-w-[60ch] text-[11.5px] leading-relaxed text-muted">
                  No identity provider is connected. Saved locations and preferences belong to this browser only.
                </p>
              </div>
              <Badge tone="neutral">
                <LogIn className="size-2.5" aria-hidden />
                Not configured
              </Badge>
            </div>
            <div className="grid gap-px border-t border-line bg-line sm:grid-cols-3">
              {[
                ['User id', '—'],
                ['Email', '—'],
                ['Session', 'none'],
              ].map(([label, value]) => (
                <div key={label} className="bg-surface px-4 py-3">
                  <div className="text-[9.5px] tracking-[0.1em] text-dim uppercase">{label}</div>
                  <div className="ap-numeric mt-1 text-[12px] text-dim">{value}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="On this device" subtitle="Data stored in this browser" />
            <div className="grid gap-px bg-line sm:grid-cols-3">
              {[
                { label: 'Saved places', value: String(locations.length) },
                { label: 'Recent searches', value: String(recent.length) },
                { label: 'Theme', value: theme === 'system' ? `system (${resolved})` : theme },
              ].map((item) => (
                <div key={item.label} className="bg-surface px-4 py-3.5">
                  <div className="text-[9.5px] tracking-[0.1em] text-dim uppercase">{item.label}</div>
                  <div className="ap-numeric mt-1.5 text-[18px] text-ink">{item.value}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line p-4">
              <Link to="/saved" className={buttonClasses('secondary', 'sm')}>
                Manage saved places
              </Link>
              <Link to="/settings" className={buttonClasses('ghost', 'sm')}>
                Open settings
              </Link>
              <span className="text-[10.5px] text-dim">Last opened {formatDateTime(new Date())}</span>
            </div>
          </Card>

          <Card>
            <CardHeader title="Account data controls" subtitle="Unavailable until sign-in exists" />
            <ul className="divide-y divide-line">
              {[
                { icon: Download, title: 'Export my data', body: 'A JSON file of your profile, saved items and history.' },
                { icon: Trash2, title: 'Delete my account', body: 'Removes your rows and anonymises usage records.' },
              ].map((row) => (
                <li key={row.title} className="flex items-start justify-between gap-4 px-4 py-3.5">
                  <div className="flex min-w-0 gap-2.5">
                    <row.icon className="mt-0.5 size-4 shrink-0 text-dim" aria-hidden />
                    <div>
                      <div className="text-[12.5px] font-medium text-ink">{row.title}</div>
                      <div className="mt-0.5 text-[11px] text-dim">{row.body}</div>
                    </div>
                  </div>
                  <Badge tone="neutral">Not available</Badge>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-4 py-2.5 text-[10.5px] text-dim">
              These actions need a server and a verified identity. They appear as labelled phases, not as buttons that
              fail silently.
            </p>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Session model" icon={<KeyRound className="size-[15px]" aria-hidden />} />
            <div className="space-y-3 p-4 text-[11.5px] leading-relaxed text-muted">
              <p>Identity is delegated to the sign-in provider. AtlasPulse never sees or stores a password.</p>
              <p>The session is an HttpOnly cookie. Private responses are marked no-store.</p>
              <p>Email and password can be added later behind the same session interface.</p>
            </div>
          </Card>
          <Card>
            <CardHeader title="Privacy" icon={<ShieldAlert className="size-[15px]" aria-hidden />} />
            <div className="px-4 pt-3 pb-4 text-[11px] leading-relaxed text-muted">
              Public weather, place search, news, rates, earthquake and NASA requests go directly from this browser
              to their providers. Those services receive your IP address and the query or coordinates needed for
              the request. No AtlasPulse account identity is sent.
            </div>
            <div className="border-t border-line px-4 py-2.5">
              <Link to="/privacy" className="text-[11px] text-accent-strong hover:text-accent">
                Read the privacy page
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </Page>
  );
}
