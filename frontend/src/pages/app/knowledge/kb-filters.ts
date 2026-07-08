import { formatRelativeTime } from '@/lib/format';
import type { ID, KnowledgeArticle } from '@/types';

/**
 * Pure filtering/sorting logic for the Knowledge Base (Blueprint §16 search
 * workflow, mocked). Kept framework-free and side-effect-free so the page just
 * declares state and calls `applyKbFilters`. Real hybrid search replaces this
 * later without changing the component contract.
 */

/** Reading-time buckets offered as a filter (Blueprint search filters). */
export type ReadingTimeFilter = 'any' | 'quick' | 'medium' | 'long';

/** Freshness buckets for the "Updated" filter. */
export type UpdatedFilter = 'any' | 'week' | 'month' | 'quarter';

/** Sort options for the results grid. */
export type KbSort = 'relevance' | 'popular' | 'recent' | 'helpful';

export interface KbFilterState {
  readonly query: string;
  readonly category: string | null;
  readonly readingTime: ReadingTimeFilter;
  readonly updated: UpdatedFilter;
  readonly bookmarkedOnly: boolean;
  readonly sort: KbSort;
}

export const defaultKbFilters: KbFilterState = {
  query: '',
  category: null,
  readingTime: 'any',
  updated: 'any',
  bookmarkedOnly: false,
  sort: 'relevance',
};

export const readingTimeOptions: readonly { value: ReadingTimeFilter; label: string }[] = [
  { value: 'any', label: 'Any length' },
  { value: 'quick', label: 'Under 4 min' },
  { value: 'medium', label: '4–6 min' },
  { value: 'long', label: '6+ min' },
];

export const updatedOptions: readonly { value: UpdatedFilter; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: 'week', label: 'Past week' },
  { value: 'month', label: 'Past month' },
  { value: 'quarter', label: 'Past 3 months' },
];

export const sortOptions: readonly { value: KbSort; label: string }[] = [
  { value: 'relevance', label: 'Most relevant' },
  { value: 'popular', label: 'Most viewed' },
  { value: 'helpful', label: 'Most helpful' },
  { value: 'recent', label: 'Recently updated' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function matchesReadingTime(article: KnowledgeArticle, filter: ReadingTimeFilter): boolean {
  const t = article.readingTimeMinutes;
  switch (filter) {
    case 'quick':
      return t < 4;
    case 'medium':
      return t >= 4 && t <= 6;
    case 'long':
      return t > 6;
    default:
      return true;
  }
}

function matchesUpdated(article: KnowledgeArticle, filter: UpdatedFilter, now: number): boolean {
  if (filter === 'any') return true;
  const ageDays = (now - new Date(article.governance.updatedAt).getTime()) / DAY_MS;
  const windows: Record<Exclude<UpdatedFilter, 'any'>, number> = { week: 7, month: 31, quarter: 93 };
  return ageDays <= windows[filter];
}

/** Lightweight relevance score for a query (mock stand-in for hybrid search). */
function scoreQuery(article: KnowledgeArticle, terms: readonly string[]): number {
  if (terms.length === 0) return 0;
  const haystackTitle = article.title.toLowerCase();
  const haystackBody = `${article.summary} ${article.category} ${article.tags.join(' ')}`.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (haystackTitle.includes(term)) score += 3;
    if (haystackBody.includes(term)) score += 1;
  }
  return score;
}

export interface ApplyKbFiltersArgs {
  readonly articles: readonly KnowledgeArticle[];
  readonly filters: KbFilterState;
  readonly bookmarkIds: ReadonlySet<ID>;
  /** Injected for pure, testable time math. Defaults to now. */
  readonly now?: number;
}

/**
 * Apply the active query + filters + sort, returning the matching articles.
 * Only PUBLISHED articles are ever surfaced (Blueprint §11.2 governance).
 */
export function applyKbFilters({
  articles,
  filters,
  bookmarkIds,
  now = Date.now(),
}: ApplyKbFiltersArgs): readonly KnowledgeArticle[] {
  const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const filtered = articles.filter((article) => {
    if (article.governance.status !== 'published') return false;
    if (filters.category && article.category !== filters.category) return false;
    if (filters.bookmarkedOnly && !bookmarkIds.has(article.id)) return false;
    if (!matchesReadingTime(article, filters.readingTime)) return false;
    if (!matchesUpdated(article, filters.updated, now)) return false;
    if (terms.length > 0 && scoreQuery(article, terms) === 0) return false;
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sort) {
      case 'popular':
        return b.views - a.views;
      case 'helpful':
        return b.helpfulCount - a.helpfulCount;
      case 'recent':
        return (
          new Date(b.governance.updatedAt).getTime() - new Date(a.governance.updatedAt).getTime()
        );
      case 'relevance':
      default:
        if (terms.length > 0) {
          const diff = scoreQuery(b, terms) - scoreQuery(a, terms);
          if (diff !== 0) return diff;
        }
        return b.views - a.views;
    }
  });

  return sorted;
}

/** Count how many filters are active beyond the base query (for a badge). */
export function countActiveFilters(filters: KbFilterState): number {
  let n = 0;
  if (filters.category) n += 1;
  if (filters.readingTime !== 'any') n += 1;
  if (filters.updated !== 'any') n += 1;
  if (filters.bookmarkedOnly) n += 1;
  return n;
}

/** Human "Updated 3 days ago" phrasing for cards. */
export function updatedLabel(article: KnowledgeArticle, now: Date = new Date()): string {
  return `Updated ${formatRelativeTime(article.governance.updatedAt, now)}`;
}
