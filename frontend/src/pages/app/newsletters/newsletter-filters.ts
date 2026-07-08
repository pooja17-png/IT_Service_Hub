import type { ID, Newsletter } from '@/types';

/**
 * Pure filtering/sorting logic for the Newsletters archive (Blueprint §16 search
 * workflow, mocked). Mirrors the Knowledge Base `kb-filters` contract: kept
 * framework-free and side-effect-free so the page just declares state and calls
 * `applyNewsletterFilters`. Real hybrid search replaces this later without
 * changing the component contract.
 */

/** Recency buckets for the "Published" filter. */
export type NewsletterDateFilter = 'any' | 'month' | 'quarter' | 'year';

/** Sort options for the results grid. */
export type NewsletterSort = 'newest' | 'oldest' | 'quickest';

export interface NewsletterFilterState {
  readonly query: string;
  readonly category: string | null;
  readonly date: NewsletterDateFilter;
  readonly bookmarkedOnly: boolean;
  readonly sort: NewsletterSort;
}

export const defaultNewsletterFilters: NewsletterFilterState = {
  query: '',
  category: null,
  date: 'any',
  bookmarkedOnly: false,
  sort: 'newest',
};

export const dateOptions: readonly { value: NewsletterDateFilter; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: 'month', label: 'Past month' },
  { value: 'quarter', label: 'Past 3 months' },
  { value: 'year', label: 'Past year' },
];

export const sortOptions: readonly { value: NewsletterSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'quickest', label: 'Quickest read' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function matchesDate(newsletter: Newsletter, filter: NewsletterDateFilter, now: number): boolean {
  if (filter === 'any') return true;
  const ageDays = (now - new Date(newsletter.publishDate).getTime()) / DAY_MS;
  const windows: Record<Exclude<NewsletterDateFilter, 'any'>, number> = {
    month: 31,
    quarter: 93,
    year: 366,
  };
  return ageDays <= windows[filter];
}

/** Lightweight relevance score for a query (mock stand-in for hybrid search). */
function scoreQuery(newsletter: Newsletter, terms: readonly string[]): number {
  if (terms.length === 0) return 0;
  const haystackTitle = newsletter.title.toLowerCase();
  const haystackBody =
    `${newsletter.summary} ${newsletter.topics.join(' ')} ${newsletter.category}`.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (haystackTitle.includes(term)) score += 3;
    if (haystackBody.includes(term)) score += 1;
  }
  return score;
}

export interface ApplyNewsletterFiltersArgs {
  readonly newsletters: readonly Newsletter[];
  readonly filters: NewsletterFilterState;
  readonly bookmarkIds: ReadonlySet<ID>;
  /** Injected for pure, testable time math. Defaults to now. */
  readonly now?: number;
}

/**
 * Apply the active query + filters + sort, returning the matching newsletters.
 */
export function applyNewsletterFilters({
  newsletters,
  filters,
  bookmarkIds,
  now = Date.now(),
}: ApplyNewsletterFiltersArgs): readonly Newsletter[] {
  const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const filtered = newsletters.filter((newsletter) => {
    if (filters.category && newsletter.category !== filters.category) return false;
    if (filters.bookmarkedOnly && !bookmarkIds.has(newsletter.id)) return false;
    if (!matchesDate(newsletter, filters.date, now)) return false;
    if (terms.length > 0 && scoreQuery(newsletter, terms) === 0) return false;
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sort) {
      case 'oldest':
        return new Date(a.publishDate).getTime() - new Date(b.publishDate).getTime();
      case 'quickest':
        return a.readTimeMinutes - b.readTimeMinutes;
      case 'newest':
      default:
        return new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime();
    }
  });

  return sorted;
}

/** Count how many filters are active beyond the base query (for a badge). */
export function countActiveNewsletterFilters(filters: NewsletterFilterState): number {
  let n = 0;
  if (filters.category) n += 1;
  if (filters.date !== 'any') n += 1;
  if (filters.bookmarkedOnly) n += 1;
  return n;
}
