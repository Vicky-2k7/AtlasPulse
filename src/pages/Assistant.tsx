import { useMemo, useRef, useState } from 'react';
import { Bot, CornerDownLeft, FileText, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { Kbd } from '@/components/ui/Kbd';
import { SourceMeta } from '@/components/ui/Provenance';
import { cn } from '@/lib/cn';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  kind?: 'not_configured';
  createdAt: number;
}

const SUGGESTIONS = [
  'Summarise today’s global picture',
  'Explain the strongest earthquake this week',
  'Compare weather in two saved places',
  'What changed in the currency reference rates?',
] as const;

const INITIAL: Message[] = [
  {
    id: 'welcome',
    role: 'assistant',
    content:
      'No model provider is configured, so this build cannot answer questions. Prompts stay in this page session and are not sent to a model; open the data pages to explore connected sources directly.',
    createdAt: 0,
  },
];

export function Assistant() {
  const [messages, setMessages] = useState<Message[]>(INITIAL);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const canSend = draft.trim().length > 1;

  const send = (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) return;
    const now = Date.now();
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: 'user', content: trimmed, createdAt: now },
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        kind: 'not_configured',
        content:
          'No AI provider is configured, so I cannot answer this question. A grounded response needs a server-side model credential and retrieved source facts. Your message stays in this page session and is not sent to a model.',
        createdAt: now + 1,
      },
    ]);
    setDraft('');
    window.setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }), 40);
  };

  const messageCount = useMemo(() => messages.filter((message) => message.role === 'user').length, [messages]);

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Sparkles className="size-3.5" aria-hidden />
            Intelligence · Assistant
          </>
        }
        title="Ask AtlasPulse"
        description="A grounded assistant for the platform's own data. It answers only from retrieved facts, names its sources, and keeps interpretation separate from evidence."
        meta={
          <>
            <Badge tone="neutral">Provider independent</Badge>
            <Badge tone="warn" dot>
              No model configured
            </Badge>
            <span className="text-[10.5px] text-dim">Keys stay on the server. They are never sent to this page.</span>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card className="flex min-h-[560px] flex-col">
          <CardHeader
            title="Conversation"
            subtitle={`${messageCount} question${messageCount === 1 ? '' : 's'} in this session`}
            icon={<Bot className="size-[15px]" aria-hidden />}
            action={<Badge tone="warn" dot>No model</Badge>}
          />

          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((message) => (
              <div key={message.id} className={cn('flex gap-3', message.role === 'user' && 'flex-row-reverse')}>
                <div
                  className={cn(
                    'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border',
                    message.role === 'user'
                      ? 'border-line-strong bg-surface-2 text-muted'
                      : 'border-accent/25 bg-accent-soft text-accent-strong',
                  )}
                  aria-hidden
                >
                  {message.role === 'user' ? <UserRound className="size-3.5" /> : <Sparkles className="size-3.5" />}
                </div>
                <div
                  className={cn(
                    'max-w-[72ch] rounded-lg border px-3.5 py-2.5',
                    message.role === 'user'
                      ? 'border-line bg-surface-2'
                      : 'border-line bg-elev',
                  )}
                >
                  <p className="text-[12.5px] leading-relaxed text-muted">{message.content}</p>
                  {message.kind === 'not_configured' ? (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
                      <Badge tone="warn" dot>
                        Not configured
                      </Badge>
                      <span className="text-[10.5px] text-dim">0 sources · no model call was made</span>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-line p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setDraft(suggestion)}
                  className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[10.5px] text-muted transition-colors hover:border-accent/40 hover:text-ink"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                send(draft);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="assistant-input" className="sr-only">
                Your question
              </label>
              <textarea
                id="assistant-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    send(draft);
                  }
                }}
                rows={2}
                placeholder="Ask about weather, quakes, rates or a country"
                className="min-h-[46px] flex-1 resize-none rounded-md border border-line bg-elev px-3 py-2.5 text-[12.5px] leading-relaxed text-ink placeholder:text-dim focus:border-accent/60 focus:outline-none"
              />
              <Button type="submit" variant="primary" disabled={!canSend} icon={<Send className="size-3.5" aria-hidden />}>
                Send
              </Button>
            </form>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-dim">
              <span className="inline-flex items-center gap-1.5">
                <Kbd>
                  <CornerDownLeft className="size-2.5" aria-hidden />
                </Kbd>
                to send · Shift + Enter for a new line
              </span>
              <span>No model request is sent until a server provider is configured</span>
            </div>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Grounding rules" icon={<ShieldCheck className="size-[15px]" aria-hidden />} />
            <ul className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
              <li>Facts come only from data already fetched and cached by the platform.</li>
              <li>Every fact must carry a source id that exists in the request.</li>
              <li>Interpretation is labelled as interpretation, not evidence.</li>
              <li>Unknown or unverifiable claims are dropped, not smoothed over.</li>
            </ul>
          </Card>

          <Card>
            <CardHeader title="Context passed to the model" subtitle="Unavailable until server setup" />
            <ul className="divide-y divide-line text-[11.5px]">
              {['News headlines and quotes', 'Weather values', 'Earthquake facts', 'Reference rates', 'Country snapshot', 'Air-quality readings'].map((item) => (
                <li key={item} className="flex items-center justify-between px-4 py-2">
                  <span className="text-muted">{item}</span>
                  <Badge tone="neutral">Off</Badge>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-4 py-2.5">
              <SourceMeta provider="No provider selected" fetchedAt={null} showIcon={false} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Models" subtitle="Configured on the server" />
            <div className="space-y-2 p-4">
              {['Freebuff', 'Google Gemini', 'OpenAI'].map((provider) => (
                <div key={provider} className="flex items-center justify-between rounded border border-line bg-surface-2/60 px-2.5 py-2">
                  <span className="text-[11.5px] text-muted">{provider}</span>
                  <Badge tone="neutral">No key</Badge>
                </div>
              ))}
              <p className="pt-1 text-[10.5px] leading-relaxed text-dim">
                The active provider is chosen by a server variable. This build has none.
              </p>
            </div>
          </Card>

          <div className="flex items-start gap-2 rounded-md border border-line bg-surface p-3 text-[10.5px] leading-relaxed text-dim">
            <FileText className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Conversation history is kept in page memory only. Nothing is sent to a model or stored on a server.
          </div>
        </aside>
      </div>
    </Page>
  );
}
