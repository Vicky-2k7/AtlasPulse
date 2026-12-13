import type { ReactNode } from 'react';
import { Page, PageHeader } from '@/components/ui/Page';

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

/** Shared reading layout for the privacy and terms pages. */
export function LegalLayout({
  eyebrow,
  title,
  description,
  updated,
  sections,
  notice,
}: {
  eyebrow: string;
  title: string;
  description: string;
  updated: string;
  sections: LegalSection[];
  notice?: ReactNode;
}) {
  return (
    <Page className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        meta={<span className="text-[10.5px] text-dim">Last updated {updated}</span>}
      />

      {notice ? (
        <div className="rounded-md border border-warn/30 bg-warn/10 px-4 py-3 text-[11.5px] leading-relaxed text-warn">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-20 lg:self-start">
          <div className="text-[9.5px] tracking-[0.14em] text-dim uppercase">On this page</div>
          <ol className="mt-2 space-y-1.5">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex gap-2 rounded py-0.5 text-[11.5px] text-muted transition-colors hover:text-ink"
                >
                  <span className="ap-numeric w-4 shrink-0 text-dim">{String(index + 1).padStart(2, '0')}</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-[76ch] space-y-8">
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-20">
              <h2 className="flex items-baseline gap-2 text-[15px] font-semibold text-ink">
                <span className="ap-numeric text-[11px] text-dim">{String(index + 1).padStart(2, '0')}</span>
                {section.title}
              </h2>
              <div className="mt-2 space-y-3 text-[12.5px] leading-[1.75] text-muted">{section.body}</div>
            </section>
          ))}
        </div>
      </div>
    </Page>
  );
}
