import { Clock, History } from 'lucide-react';

import { assistantRecentSearches } from '@/mocks';

/**
 * RecentSearchesRow — the "pick up where you left off" strip on the empty state
 * (Blueprint §15.1 empty state → recent searches). Presents prior questions as
 * one-tap re-asks. UI-only seed data — this is NOT persisted conversation
 * history, just a demonstrative recents list.
 */
export function RecentSearchesRow({ onSelect }: { onSelect: (question: string) => void }) {
  if (assistantRecentSearches.length === 0) return null;

  return (
    <div>
      <p className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted">
        <History className="size-3.5 text-brand-500" aria-hidden />
        Recent searches
      </p>
      <div className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {assistantRecentSearches.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => onSelect(question)}
            className="group flex items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-brand-50/60 dark:hover:bg-brand-950/30"
          >
            <Clock className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-sm text-foreground-muted group-hover:text-brand-700 dark:group-hover:text-brand-200">
              {question}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
