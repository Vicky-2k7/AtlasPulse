import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CornerDownLeft, Globe2, Loader2, MapPin, Search, Trash2, X } from 'lucide-react';
import { Kbd } from '@/components/ui/Kbd';
import { useSavedLocations } from '@/features/saved/useSavedLocations';
import { searchLocal, type SearchResult } from '@/features/search/searchIndex';
import { useRecentSearches } from '@/features/search/useRecentSearches';
import { cn } from '@/lib/cn';

/**
 * Global search. It runs a debounced query against the local index (routes and
 * saved places); source-specific searches live on their relevant pages.
 * Mounted only while open, so each opening starts from a clean state.
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <PaletteBody onClose={onClose} />;
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { locations } = useSavedLocations();
  const { recent, remember, clear } = useRecentSearches();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const searching = query.trim().length > 0 && query !== debounced;
  const results = useMemo(() => searchLocal(debounced, locations), [debounced, locations]);
  const showHint = debounced.trim().length === 0;

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);

    const onDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(
        'input, button, select, textarea, [href], [tabindex]:not([tabindex="-1"])',
      )).filter((element) => !element.hasAttribute('disabled'));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
      } else if (!panel.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onDialogKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onDialogKeyDown);
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(query);
      setActive(0);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (result: SearchResult) => {
    remember(query);
    void navigate(result.to);
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter') {
      // Enter before the debounce settles should still open the top match.
      const chosen = results[active] ?? (query.trim().length > 0 ? searchLocal(query, locations)[0] : undefined);
      if (chosen) {
        event.preventDefault();
        go(chosen);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[8vh] sm:pt-[12vh]">
      <div className="absolute inset-0 bg-black/65 ap-fade-in backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-line-strong bg-elev shadow-2xl ap-rise"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 shrink-0 text-dim" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search pages and saved places"
            aria-label="Search AtlasPulse"
            aria-controls="global-search-results"
            aria-activedescendant={!showHint && results[active] ? `search-result-${active}` : undefined}
            className="h-13 flex-1 bg-transparent py-4 text-[14px] text-ink placeholder:text-dim focus:outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          {searching ? <Loader2 className="size-4 animate-spin text-dim" aria-hidden /> : null}
          <button type="button" onClick={onClose} aria-label="Close search" className="rounded p-1 text-dim hover:text-ink">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div id="global-search-results" ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
          {showHint ? (
            <div className="space-y-3 p-2">
              {recent.length > 0 ? (
                <div>
                  <div className="flex items-center justify-between px-1 pb-1.5">
                    <span className="text-[10px] font-medium tracking-[0.12em] text-dim uppercase">Recent</span>
                    <button
                      type="button"
                      onClick={clear}
                      className="inline-flex items-center gap-1 text-[10.5px] text-dim hover:text-muted"
                    >
                      <Trash2 className="size-3" aria-hidden /> Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recent.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setQuery(item)}
                        className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] text-muted hover:border-accent/40 hover:text-ink"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="rounded-md border border-line bg-surface/60 px-3 py-2.5">
                <div className="flex items-center gap-2 text-[11.5px] text-muted">
                  <Globe2 className="size-3.5 text-accent" aria-hidden />
                  Local index: pages and your saved places
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-dim">
                  Global search covers pages and saved places. Use the News page for publisher coverage and add a
                  place through the geocoding search.
                </p>
              </div>
            </div>
          ) : results.length === 0 && !searching ? (
            <div className="px-4 py-10 text-center">
              <p className="text-[13px] font-medium text-ink">No local matches for “{debounced.trim()}”</p>
              <p className="mx-auto mt-1 max-w-[46ch] text-[11.5px] leading-relaxed text-dim">
                Try a page name such as weather, currency or map. External feeds are searched on their own pages.
              </p>
            </div>
          ) : (
            <ul role="listbox" aria-label="Search results" className="space-y-0.5">
              {results.map((result, index) => {
                const Icon = result.item?.icon ?? MapPin;
                return (
                  <li key={result.id}>
                    <button
                      type="button"
                      id={`search-result-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={index === active}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => go(result)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors',
                        index === active ? 'bg-surface-2' : 'hover:bg-surface-2/60',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded border',
                          index === active
                            ? 'border-accent/30 bg-accent-soft text-accent-strong'
                            : 'border-line bg-surface-2 text-dim',
                        )}
                      >
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium text-ink">{result.title}</span>
                        <span className="block truncate text-[11px] text-dim">{result.subtitle}</span>
                      </span>
                      <span className="shrink-0 text-[10px] tracking-[0.06em] text-dim uppercase">
                        {result.kind === 'place' ? 'Saved' : 'Page'}
                      </span>
                      <ArrowRight
                        className={cn('size-3.5 shrink-0', index === active ? 'text-accent' : 'text-transparent')}
                        aria-hidden
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-surface/40 px-4 py-2 text-[10.5px] text-dim">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>
                <CornerDownLeft className="size-2.5" aria-hidden />
              </Kbd>
              open
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>esc</Kbd> close
            </span>
          </div>
          <span className="hidden sm:block">AtlasPulse search · local index</span>
        </div>
      </div>
    </div>
  );
}
