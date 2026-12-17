import { useCallback, useMemo, useRef, useState } from 'react';
import { Bot, CornerDownLeft, RefreshCcw, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Page, PageHeader } from '@/components/ui/Page';
import { Kbd } from '@/components/ui/Kbd';
import { DailyBriefing } from '@/features/intelligence/DailyBriefing';
import { INTELLIGENCE_SOURCES, askIntelligence, intelligenceMode } from '@/features/intelligence/engine';
import type { IntelligenceAnswer, IntelligenceFact } from '@/features/intelligence/types';
import { cn } from '@/lib/cn';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  answer?: IntelligenceAnswer;
  createdAt: number;
}

const SUGGESTIONS = [
  'Summarise today’s global picture',
  'Explain the strongest earthquake this week',
  'Compare weather in two saved places',
  'What changed in the currency reference rates?',
] as const;

export function Assistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const mode = intelligenceMode();
  const canSend = draft.trim().length > 1 && !busy;

  const ask = useCallback(
    async (question: string, appendUser: boolean) => {
      const trimmed = question.trim();
      if (trimmed.length < 2 || busy) return;
      setBusy(true);
      setError(null);
      setLastQuestion(trimmed);
      if (appendUser) {
        setMessages((current) => [
          ...current,
          { id: crypto.randomUUID(), role: 'user', content: trimmed, createdAt: Date.now() },
        ]);
        setDraft('');
      }
      try {
        const answer = await askIntelligence(trimmed);
        setMessages((current) => [
          ...current,
          { id: crypto.randomUUID(), role: 'assistant', content: answer.summary, answer, createdAt: Date.now() },
        ]);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'The intelligence service did not answer. Please retry.');
      } finally {
        setBusy(false);
        window.setTimeout(() => {
          listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
        }, 40);
      }
    },
    [busy],
  );

  const newConversation = () => {
    if (busy) return;
    setMessages([]);
    setDraft('');
    setError(null);
    setLastQuestion(null);
  };

  const questionCount = useMemo(
    () => messages.filter((message) => message.role === 'user').length,
    [messages],
  );

  const sourceLabel = (answer: IntelligenceAnswer, fact: IntelligenceFact) =>
    answer.sources.find((item) => item.id === fact.sourceId)?.provider ?? fact.sourceId;

  return (
    <Page className="space-y-5">
      <PageHeader
        eyebrow={
          <>
            <Sparkles className="size-3.5" aria-hidden />
            Intelligence · AtlasPulse Intelligence
          </>
        }
        title="Ask AtlasPulse"
        description="A grounded assistant for the platform's own data. It uses only available datasets, names its sources, and keeps interpretation separate from verified facts."
        actions={
          <Button variant="secondary" icon={<RefreshCcw className="size-3.5" aria-hidden />} onClick={newConversation} disabled={busy || messages.length === 0}>
            New conversation
          </Button>
        }
        meta={
          <>
            <Badge tone="neutral">Provider independent</Badge>
            <Badge tone={mode === 'demo' ? 'accent' : 'ok'} dot>
              {mode === 'demo' ? 'AtlasPulse Intelligence Demo Mode' : 'Live service'}
            </Badge>
            <span className="text-[10.5px] text-dim">
              Model selection and keys stay on the server. They are never sent to this page.
            </span>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <Card className="flex min-h-[620px] min-w-0 flex-col">
          <CardHeader
            title="Conversation"
            subtitle={`${questionCount} question${questionCount === 1 ? '' : 's'} in this session`}
            icon={<Bot className="size-[15px]" aria-hidden />}
            action={
              <Badge tone={mode === 'demo' ? 'accent' : 'ok'} dot>
                {mode === 'demo' ? 'Demo mode' : 'Live'}
              </Badge>
            }
          />

          <div ref={listRef} className="flex flex-1 flex-col overflow-y-auto p-4">
            {messages.length === 0 && !busy && !error ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
                <div className="flex size-12 items-center justify-center rounded-xl border border-accent/30 bg-accent-soft text-accent-strong">
                  <Sparkles className="size-6" aria-hidden />
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">AtlasPulse Intelligence</h2>
                  <p className="mx-auto mt-1.5 max-w-[60ch] text-[12px] leading-relaxed text-muted">
                    Ask about news, weather, earthquakes, reference rates, country profiles, air quality or space.
                    Every answer lists its sources and separates verified facts from interpretation.
                  </p>
                </div>
                <Badge tone={mode === 'demo' ? 'accent' : 'ok'} dot>
                  {mode === 'demo'
                    ? 'Demo mode — answers use the built-in sample dataset'
                    : 'Live service connected'}
                </Badge>
                <div className="grid w-full max-w-xl gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void ask(suggestion, true)}
                      disabled={busy}
                      className="rounded-md border border-line bg-surface-2/60 px-3 py-2.5 text-left text-[11.5px] text-muted transition-colors hover:border-accent/40 hover:text-ink disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
                {mode === 'demo' ? (
                  <p className="max-w-[56ch] text-[10.5px] leading-relaxed text-dim">
                    Demo mode is on because no server AI endpoint is configured. No AI model is called, and the
                    values are sample content from the built-in demo dataset.
                  </p>
                ) : null}
              </div>
            ) : null}

            {messages.length > 0 || busy || error ? (
              <div className="space-y-4">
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

                    {message.role === 'user' ? (
                      <div className="max-w-[72ch] rounded-lg border border-line bg-surface-2 px-3.5 py-2.5">
                        <p className="text-[12.5px] leading-relaxed text-ink">{message.content}</p>
                      </div>
                    ) : message.answer ? (
                      <div className="max-w-[78ch] rounded-lg border border-line bg-elev px-3.5 py-3">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-accent-strong">
                            <Sparkles className="size-3.5" aria-hidden />
                            AtlasPulse Intelligence
                          </span>
                          <Badge tone={message.answer.mode === 'demo' ? 'accent' : 'ok'} dot>
                            {message.answer.mode === 'demo' ? 'Demo answer' : 'Live answer'}
                          </Badge>
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-ink">{message.answer.summary}</p>

                        {message.answer.facts.length > 0 ? (
                          <div className="mt-3">
                            <div className="ap-telemetry-label">Verified facts in the dataset</div>
                            <ul className="mt-1.5 space-y-1.5">
                              {message.answer.facts.map((fact, index) => (
                                <li key={`${message.id}-fact-${index}`} className="flex gap-2 text-[11.5px] leading-relaxed text-muted">
                                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-accent" aria-hidden />
                                  <span>
                                    {fact.text}{' '}
                                    <span className="ap-numeric text-[10px] text-dim">[{sourceLabel(message.answer!, fact)}]</span>
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {message.answer.interpretation ? (
                          <div className="mt-3 rounded-md border border-line bg-surface-2/50 px-3 py-2">
                            <div className="ap-telemetry-label">Interpretation · not a verified fact</div>
                            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{message.answer.interpretation}</p>
                          </div>
                        ) : null}

                        {message.answer.sources.length > 0 ? (
                          <div className="mt-3 border-t border-line pt-2.5">
                            <div className="ap-telemetry-label">Sources</div>
                            <ul className="mt-1.5 flex flex-wrap gap-1.5">
                              {message.answer.sources.map((item) => (
                                <li key={item.id}>
                                  <Badge tone="neutral">
                                    {item.label} · {item.provider}
                                  </Badge>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        <p className="mt-2.5 text-[10.5px] leading-relaxed text-dim">{message.answer.disclaimer}</p>

                        {message.answer.followUps.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {message.answer.followUps.map((followUp) => (
                              <button
                                key={followUp}
                                type="button"
                                disabled={busy}
                                onClick={() => void ask(followUp, true)}
                                className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[10.5px] text-muted transition-colors hover:border-accent/40 hover:text-ink disabled:opacity-50"
                              >
                                {followUp}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ))}

                {busy ? (
                  <div className="flex gap-3" role="status" aria-live="polite">
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-accent/25 bg-accent-soft text-accent-strong" aria-hidden>
                      <Sparkles className="size-3.5" />
                    </div>
                    <div className="rounded-lg border border-line bg-elev px-3.5 py-2.5 text-[12px] text-muted">
                      {mode === 'demo' ? 'Preparing a demonstration answer from the demo dataset…' : 'Retrieving platform data and preparing an answer…'}
                    </div>
                  </div>
                ) : null}

                {error ? (
                  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3">
                    <div>
                      <p className="text-[12px] font-medium text-danger">The intelligence service did not answer</p>
                      <p className="mt-0.5 text-[11px] text-muted">{error}</p>
                    </div>
                    {lastQuestion ? (
                      <Button size="sm" variant="secondary" icon={<RefreshCcw className="size-3.5" aria-hidden />} onClick={() => void ask(lastQuestion, false)} disabled={busy}>
                        Retry
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="border-t border-line p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SUGGESTIONS.slice(0, 3).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setDraft(suggestion)}
                  disabled={busy}
                  className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[10.5px] text-muted transition-colors hover:border-accent/40 hover:text-ink disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void ask(draft, true);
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
                    void ask(draft, true);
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
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-dim">
              <span className="inline-flex items-center gap-1.5">
                <Kbd>
                  <CornerDownLeft className="size-2.5" aria-hidden />
                </Kbd>
                to send · Shift + Enter for a new line
              </span>
              <span>
                {mode === 'demo'
                  ? 'Demo mode: no model call is made'
                  : 'Live: the server retrieves data and calls the configured model'}
              </span>
            </div>
          </div>
        </Card>

        <aside className="min-w-0 space-y-4">
          <Card>
            <CardHeader
              title="Daily briefing"
              subtitle={mode === 'demo' ? 'Demonstration when no model is configured' : 'Generated by AtlasPulse Intelligence'}
            />
            <DailyBriefing compact />
          </Card>

          <Card>
            <CardHeader title="Information sources" subtitle="What the assistant can use" />
            <ul className="divide-y divide-line text-[11.5px]">
              {INTELLIGENCE_SOURCES.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 px-4 py-2">
                  <div className="min-w-0">
                    <span className="block text-muted">{item.label}</span>
                    <span className="block truncate text-[10px] text-dim">{item.provider} · {item.detail}</span>
                  </div>
                  <Badge tone={mode === 'demo' ? 'accent' : item.live ? 'ok' : 'warn'}>
                    {mode === 'demo' ? 'Demo sample' : item.live ? 'Live' : 'Needs key'}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="How answers are grounded" icon={<ShieldCheck className="size-[15px]" aria-hidden />} />
            <ul className="space-y-2.5 p-4 text-[11.5px] leading-relaxed text-muted">
              <li>Answers use only datasets that are connected and available.</li>
              <li>Each fact names the source that supports it.</li>
              <li>Interpretation is labelled separately from verified facts.</li>
              <li>The assistant says when data is missing. It does not invent values.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </Page>
  );
}
