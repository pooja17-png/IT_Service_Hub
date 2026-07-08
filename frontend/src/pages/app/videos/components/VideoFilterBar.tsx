import { SlidersHorizontal, X } from 'lucide-react';

import { Button } from '@/components/ui';
import type { KnowledgeCategory } from '@/types';

import {
  countActiveVideoFilters,
  difficultyOptions,
  durationOptions,
  sortOptions,
  type DifficultyFilter,
  type DurationFilter,
  type VideoFilterState,
  type VideoSort,
} from '../video-filters';
import { FilterSelect } from './FilterSelect';

interface VideoFilterBarProps {
  filters: VideoFilterState;
  categories: readonly KnowledgeCategory[];
  resultCount: number;
  onChange: (patch: Partial<VideoFilterState>) => void;
  onReset: () => void;
  /** Opens the category/filter drawer on mobile. */
  onOpenMobileFilters: () => void;
}

/**
 * VideoFilterBar — the toolbar above the results grid (Blueprint §16 search
 * filters). Left: result count + active-filter reset. Right: difficulty,
 * duration, and sort controls, plus a mobile "Filters" trigger for the category
 * drawer. Category options mirror the sidebar so both entry points stay in sync;
 * the category select is hidden on desktop where the sidebar owns it.
 */
export function VideoFilterBar({
  filters,
  categories,
  resultCount,
  onChange,
  onReset,
  onOpenMobileFilters,
}: VideoFilterBarProps) {
  const activeCount = countActiveVideoFilters(filters);

  const categoryOptions = [
    { value: '__all__', label: 'All categories' },
    ...categories.map((c) => ({ value: c.value, label: c.label })),
  ];

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3">
        <p className="text-sm text-foreground-muted">
          <span className="font-semibold text-foreground">{resultCount}</span>{' '}
          {resultCount === 1 ? 'video' : 'videos'}
        </p>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-foreground-muted transition-colors hover:text-foreground"
          >
            <X className="size-3" aria-hidden />
            Clear {activeCount} {activeCount === 1 ? 'filter' : 'filters'}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Mobile-only filter drawer trigger (categories live in the drawer) */}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="lg:hidden"
          onClick={onOpenMobileFilters}
          leftIcon={<SlidersHorizontal />}
        >
          Filters
          {activeCount > 0 && (
            <span className="ml-1 rounded-full bg-brand-500 px-1.5 text-[0.625rem] font-semibold text-primary-foreground">
              {activeCount}
            </span>
          )}
        </Button>

        {/* Category select — hidden on desktop where the sidebar owns it */}
        <FilterSelect
          label="Category"
          className="hidden min-w-[9rem] sm:block lg:hidden"
          value={filters.category ?? '__all__'}
          active={filters.category !== null}
          options={categoryOptions}
          onChange={(value) => onChange({ category: value === '__all__' ? null : value })}
        />

        <FilterSelect<DifficultyFilter>
          label="Difficulty"
          className="min-w-[8rem]"
          value={filters.difficulty}
          active={filters.difficulty !== 'any'}
          options={difficultyOptions}
          onChange={(value) => onChange({ difficulty: value })}
        />
        <FilterSelect<DurationFilter>
          label="Duration"
          className="min-w-[8rem]"
          value={filters.duration}
          active={filters.duration !== 'any'}
          options={durationOptions}
          onChange={(value) => onChange({ duration: value })}
        />
        <FilterSelect<VideoSort>
          label="Sort by"
          className="min-w-[9rem]"
          value={filters.sort}
          options={sortOptions}
          onChange={(value) => onChange({ sort: value })}
        />
      </div>
    </div>
  );
}
