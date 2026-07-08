import { Clock, Hash, TrendingUp } from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

interface SearchSuggestionsProps {
  recent: readonly string[];
  popular: readonly string[];
  topics: readonly string[];
  onPick: (value: string) => void;
}

interface SuggestionGroupProps {
  icon: LucideIcon;
  title: string;
  items: readonly string[];
  onPick: (value: string) => void;
  pill?: boolean;
}

function SuggestionGroup({ icon: Icon, title, items, onPick, pill = false }: SuggestionGroupProps) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
        <Icon className="size-3.5" aria-hidden />
        {title}
      </p>
      {pill ? (
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <button
              key={item}
              type="button"
              // Use onMouseDown so the pick fires before the input's blur closes the panel.
              onMouseDown={(e) => {
                e.preventDefault();
                onPick(item);
              }}
              className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground-muted transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:border-brand-700 dark:hover:bg-brand-950/40 dark:hover:text-brand-200"
            >
              {item}
            </button>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => (
            <li key={item}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onPick(item);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <Icon className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden />
                <span className="truncate">{item}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * SearchSuggestions — the dropdown surfaced when the hero search is focused and
 * empty (Blueprint §16 "designed as if it already exists"). Shows recent,
 * popular, and suggested-topic entry points so the search never starts blank.
 * Picks use onMouseDown to beat the input blur.
 */
export function SearchSuggestions({ recent, popular, topics, onPick }: SearchSuggestionsProps) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <SuggestionGroup icon={Clock} title="Recent searches" items={recent} onPick={onPick} />
      <SuggestionGroup icon={TrendingUp} title="Popular searches" items={popular} onPick={onPick} />
      <div className="sm:col-span-2">
        <SuggestionGroup icon={Hash} title="Suggested topics" items={topics} onPick={onPick} pill />
      </div>
    </div>
  );
}
