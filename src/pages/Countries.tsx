import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe2, Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardFooter, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { NotConnectedState } from '@/components/ui/States';
import { SourceMeta } from '@/components/ui/Provenance';

const PROFILE_FIELDS = [
  'Common and official name',
  'Flag and ISO codes',
  'Capital and region',
  'Population and area',
  'Languages and currencies',
  'Borders and time zones',
] as const;

export function Countries() {
  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Globe2 className="size-3.5" aria-hidden />
            Explore · Countries
          </>
        }
        title="Country explorer"
        description="Country profiles will use REST Countries v5. The provider requires a server-side key; this page does not show an empty or invented country dataset while that integration is unconfigured."
        meta={
          <>
            <Badge tone="neutral">REST Countries v5</Badge>
            <Badge tone="warn" dot>Server key required</Badge>
            <span className="text-[10.5px] text-dim">v3.1 is retired; v5 credentials must stay on the server.</span>
          </>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader title="Country dataset" subtitle="Search and profiles are unavailable until the secure provider route is configured." action={<Badge tone="warn">Not connected</Badge>} />
          <NotConnectedState provider="REST Countries v5" feature="Country search and profiles" phase="Server key required" />
          <div className="mx-4 mb-4 flex items-start gap-2 rounded-md border border-line bg-surface-2/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
            <p>The REST Countries key is not present in this frontend. A server-side proxy must be configured before country search can run.</p>
          </div>
          <CardFooter>
            <SourceMeta provider="REST Countries v5" fetchedAt={null} note="not configured" />
            <Link to="/about" className="inline-flex items-center gap-1 text-[10.5px] text-accent-strong hover:text-accent">
              Provider status <ArrowUpRight className="size-3" aria-hidden />
            </Link>
          </CardFooter>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Country profile" subtitle="Fields shown when records are available" />
            <ul className="divide-y divide-line">
              {PROFILE_FIELDS.map((field) => (
                <li key={field} className="flex items-center gap-2.5 px-4 py-2.5 text-[11.5px] text-muted">
                  <span className="size-1 rounded-full bg-accent" aria-hidden />
                  {field}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Comparison" subtitle="Requires country records" />
            <div className="space-y-3 p-4">
              <p className="text-[11px] leading-relaxed text-muted">Compare population, area, region, languages, currencies, borders and time zones after the country source is configured.</p>
              <Badge tone="warn">Waiting for secure provider setup</Badge>
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
