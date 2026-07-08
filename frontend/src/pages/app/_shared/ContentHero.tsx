import { Search, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

interface ContentHeroProps {
  /** Small pill above the headline (icon + text). */
  eyebrowIcon: LucideIcon;
  eyebrow: string;
  /** Headline; the `accent` portion is brand-gradient highlighted. */
  title: string;
  accent: string;
  subtitle: string;
  /** Search field props (optional — omit to render a search-less hero). */
  query?: string;
  onQueryChange?: (value: string) => void;
  onFocusChange?: (focused: boolean) => void;
  placeholders?: readonly string[];
  /** Optional right-aligned action rendered inside the search bar. */
  action?: React.ReactNode;
  /** Result-count helper line under the bar. */
  resultCount?: number;
  resultNoun?: string;
  className?: string;
}

/**
 * ContentHero — the shared premium hero used across the Videos, Newsletters, and
 * Alerts modules so all three read as one integrated experience. It reuses the
 * exact brand-mesh + glowing-search-bar treatment established by the Knowledge
 * Base hero (Blueprint §18.3 search-forward), parameterised only by copy and an
 * optional inline action. When no search props are passed it renders a clean
 * headline hero (used by the Alerts notification center).
 */
export function ContentHero({
  eyebrowIcon: EyebrowIcon,
  eyebrow,
  title,
  accent,
  subtitle,
  query,
  onQueryChange,
  onFocusChange,
  placeholders = ['Search…'],
  action,
  resultCount,
  resultNoun = 'result',
  className,
}: ContentHeroProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const hasSearch = typeof query === 'string' && typeof onQueryChange === 'function';
  const trimmed = query?.trim() ?? '';

  // Cycle placeholder text only while the field is empty.
  useEffect(() => {
    if (!hasSearch || query) return;
    const id = window.setInterval(() => {
      setPlaceholderIndex((i) => (i + 1) % placeholders.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [hasSearch, query, placeholders.length]);

  return (
    <section
      className={cn(
        'bg-hero-glow bg-brand-mesh relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-12 sm:px-10 sm:py-14',
        className,
      )}
    >
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200">
          <EyebrowIcon className="size-3.5" aria-hidden />
          {eyebrow}
        </span>

        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {title} <span className="text-gradient-brand">{accent}</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm text-foreground-muted sm:text-base">{subtitle}</p>

        {hasSearch && (
          <div className="group relative mt-8 w-full">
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
                onChange={(e) => onQueryChange?.(e.target.value)}
                onFocus={() => onFocusChange?.(true)}
                onBlur={() => onFocusChange?.(false)}
                placeholder={placeholders[placeholderIndex]}
                aria-label={eyebrow}
                className="h-16 w-full bg-transparent text-base text-foreground outline-none placeholder:text-foreground-subtle sm:text-lg"
              />

              {trimmed && (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange?.('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-foreground-subtle transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}

              {action && <div className="hidden shrink-0 sm:block">{action}</div>}
            </div>

            {typeof resultCount === 'number' && (
              <div
                className="absolute -bottom-6 left-1.5 flex items-center gap-1.5 text-xs text-foreground-subtle"
                aria-live="polite"
              >
                <span>
                  {resultCount} {resultCount === 1 ? resultNoun : `${resultNoun}s`}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
