import type { ID, TrainingVideo } from '@/types';

/**
 * Pure filtering/sorting logic for the Training Videos learning portal
 * (Blueprint §16 search workflow, mocked). Framework-free and side-effect-free,
 * mirroring `kb-filters` so the page just declares state and calls
 * `applyVideoFilters`. Real hybrid search replaces this later without changing
 * the component contract.
 */

/** Learning difficulty offered as a filter (plus an "any" escape hatch). */
export type DifficultyFilter = 'any' | 'beginner' | 'intermediate' | 'advanced';

/** Duration buckets offered as a filter. */
export type DurationFilter = 'any' | 'short' | 'medium' | 'long';

/** Sort options for the results grid. */
export type VideoSort = 'relevance' | 'popular' | 'recent' | 'shortest';

export interface VideoFilterState {
  readonly query: string;
  readonly category: string | null;
  readonly difficulty: DifficultyFilter;
  readonly duration: DurationFilter;
  readonly bookmarkedOnly: boolean;
  readonly sort: VideoSort;
}

export const defaultVideoFilters: VideoFilterState = {
  query: '',
  category: null,
  difficulty: 'any',
  duration: 'any',
  bookmarkedOnly: false,
  sort: 'relevance',
};

export const difficultyOptions: readonly { value: DifficultyFilter; label: string }[] = [
  { value: 'any', label: 'Any level' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export const durationOptions: readonly { value: DurationFilter; label: string }[] = [
  { value: 'any', label: 'Any length' },
  { value: 'short', label: 'Under 4 min' },
  { value: 'medium', label: '4–8 min' },
  { value: 'long', label: '8+ min' },
];

export const sortOptions: readonly { value: VideoSort; label: string }[] = [
  { value: 'relevance', label: 'Most relevant' },
  { value: 'popular', label: 'Most watched' },
  { value: 'recent', label: 'Recently added' },
  { value: 'shortest', label: 'Shortest first' },
];

/** Duration bucket boundaries in seconds: short <4min, medium 4–8min, long >8min. */
const SHORT_MAX = 4 * 60;
const LONG_MIN = 8 * 60;

function matchesDifficulty(video: TrainingVideo, filter: DifficultyFilter): boolean {
  return filter === 'any' || video.difficulty === filter;
}

function matchesDuration(video: TrainingVideo, filter: DurationFilter): boolean {
  const d = video.durationSeconds;
  switch (filter) {
    case 'short':
      return d < SHORT_MAX;
    case 'medium':
      return d >= SHORT_MAX && d <= LONG_MIN;
    case 'long':
      return d > LONG_MIN;
    default:
      return true;
  }
}

/** Lightweight relevance score for a query (mock stand-in for hybrid search). */
function scoreQuery(video: TrainingVideo, terms: readonly string[]): number {
  if (terms.length === 0) return 0;
  const haystackTitle = video.title.toLowerCase();
  const haystackBody = `${video.summary} ${video.category} ${video.tags.join(' ')}`.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (haystackTitle.includes(term)) score += 3;
    if (haystackBody.includes(term)) score += 1;
  }
  return score;
}

export interface ApplyVideoFiltersArgs {
  readonly videos: readonly TrainingVideo[];
  readonly filters: VideoFilterState;
  readonly bookmarkIds: ReadonlySet<ID>;
}

/**
 * Apply the active query + filters + sort, returning the matching videos.
 * Only PUBLISHED videos are ever surfaced (Blueprint §11.2 governance).
 */
export function applyVideoFilters({
  videos,
  filters,
  bookmarkIds,
}: ApplyVideoFiltersArgs): readonly TrainingVideo[] {
  const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const filtered = videos.filter((video) => {
    if (video.governance.status !== 'published') return false;
    if (filters.category && video.category !== filters.category) return false;
    if (filters.bookmarkedOnly && !bookmarkIds.has(video.id)) return false;
    if (!matchesDifficulty(video, filters.difficulty)) return false;
    if (!matchesDuration(video, filters.duration)) return false;
    if (terms.length > 0 && scoreQuery(video, terms) === 0) return false;
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sort) {
      case 'popular':
        return b.views - a.views;
      case 'recent':
        return (
          new Date(b.governance.updatedAt).getTime() - new Date(a.governance.updatedAt).getTime()
        );
      case 'shortest':
        return a.durationSeconds - b.durationSeconds;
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
export function countActiveVideoFilters(filters: VideoFilterState): number {
  let n = 0;
  if (filters.category) n += 1;
  if (filters.difficulty !== 'any') n += 1;
  if (filters.duration !== 'any') n += 1;
  if (filters.bookmarkedOnly) n += 1;
  return n;
}
