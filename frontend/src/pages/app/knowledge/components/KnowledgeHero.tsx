import { CornerDownLeft, Search, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

/** Placeholder examples cycled in the hero search field (Blueprint §33 demo). */
const PLACEHOLDERS: readonly string[] = [
  'Search or ask anything…',
  'How do I reset my password?',
  'VPN setup',
  'Outlook not opening',
  'Laptop troubleshooting',
  'Software installation',
];

interface KnowledgeHeroProps {
  query: string;
  onQueryChange: (value: string) => void;
  /** Focused/blurred so the page can show the search suggestions panel. */
  onFocusChange: (focused: boolean) => void;
  /** Ask the AI assistant with the current query as context (UI-only flow). */
  onAskAi: (query: string) => void;
  resultCount: number;
}

/**
 * KnowledgeHero — the AI-first search experience and the primary visual anchor
 * of the Knowledge Base (Blueprint §18.3 search-forward, §12.3 "AI is one action
 * away", §33 "felt, not described"). An oversized, glowing search bar sits front
 * and centre with an animated placeholder; an inline "Ask AI" affordance makes
 * clear that search and the assistant are one integrated surface, not a separate
 * chatbot. Search is designed as if the backend already exists.
 */
export function KnowledgeHero({
  query,
  onQueryChange,
  onFocusChange,
  onAskAi,
  resultCount,
}: KnowledgeHeroProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const trimmed = query.trim();

  // Cycle the placeholder only while the field is empty.
  useEffect(() => {
    if (query) return;
    const id = window.setInterval(() => {
      setPlaceholderIndex((i) => (i + 1) % PLACEHOLDERS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [query]);

  return (
    <section className="bg-hero-glow bg-brand-mesh relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-12 sm:px-10 sm:py-16">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200">
          <Sparkles className="size-3.5" aria-hidden />
          AI-powered Knowledge Base
        </span>

        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          What can we help you <span className="text-gradient-brand">solve?</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm text-foreground-muted sm:text-base">
          Search thousands of approved IT answers — or ask the AI Assistant and get a grounded,
          cited response in seconds.
        </p>

        {/* Primary focus: the oversized AI search bar */}
        <div className="group relative mt-8 w-full">
          {/* Soft brand glow behind the bar to pull the eye here first. */}
          <div
            className="pointer-events-none absolute -inset-2 rounded-2xl bg-brand-500/10 opacity-0 blur-xl transition-opacity duration-300 group-focus-within:opacity-100"
            aria-hidden
          />
          <div
            className={cn(
              'relative flex items-center gap-3 rounded-2xl border border-input bg-surface pl-5 pr-2.5 shadow-lg transition-[box-shadow,border-color] duration-200',
              'focus-within:border-ring focus-within:shadow-xl focus-within:ring-4 focus-within:ring-ring/15',
            )}
          >
            <Search className="size-5 shrink-0 text-brand-500" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onFocus={() => onFocusChange(true)}
              onBlur={() => onFocusChange(false)}
              onKeyDown={(e) => {
                // Enter with a query routes to the AI assistant (search-first → ask).
                if (e.key === 'Enter' && trimmed) onAskAi(trimmed);
              }}
              placeholder={PLACEHOLDERS[placeholderIndex]}
              aria-label="Search the knowledge base or ask the AI Assistant"
              className="h-16 w-full bg-transparent text-base text-foreground outline-none placeholder:text-foreground-subtle sm:text-lg"
            />

            {query && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-foreground-subtle transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}

            {/* Inline Ask AI action — the always-present AI affordance. */}
            <button
              type="button"
              onClick={() => onAskAi(trimmed)}
              className="hidden h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-brand transition-[transform,background-color] duration-200 hover:bg-primary-emphasis hover:-translate-y-px active:translate-y-0 active:scale-[0.98] sm:inline-flex"
            >
              <Sparkles className="size-4" aria-hidden />
              Ask AI
            </button>
          </div>

          {/* Helper line: result count OR a hint that Enter asks the AI. */}
          <div
            className="absolute -bottom-6 left-1.5 flex items-center gap-1.5 text-xs text-foreground-subtle"
            aria-live="polite"
          >
            {trimmed ? (
              <>
                <span>
                  {resultCount} {resultCount === 1 ? 'result' : 'results'}
                </span>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1">
                  Press
                  <kbd className="inline-flex items-center gap-0.5 rounded border border-border bg-surface-muted px-1 py-px font-sans text-[0.625rem] font-medium text-foreground-muted">
                    <CornerDownLeft className="size-2.5" aria-hidden />
                    Enter
                  </kbd>
                  to ask AI
                </span>
              </>
            ) : (
              <span>Try “reset password”, “VPN”, or ask a full question</span>
            )}
          </div>
        </div>

        {/* Mobile Ask AI button (the inline one is hidden on small screens). */}
        <button
          type="button"
          onClick={() => onAskAi(trimmed)}
          className="mt-9 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-brand transition-colors hover:bg-primary-emphasis active:scale-[0.98] sm:hidden"
        >
          <Sparkles className="size-4" aria-hidden />
          Ask the AI Assistant
        </button>
      </div>
    </section>
  );
}
