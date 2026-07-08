import { SlidersHorizontal, X } from 'lucide-react';

import { Button } from '@/components/ui';
import type { KnowledgeCategory } from '@/types';

import {
  countActiveNewsletterFilters,
  dateOptions,
  sortOptions,
  type NewsletterDateFilter,
  type NewsletterFilterState,
  type NewsletterSort,
} from '../newsletter-filters';
import { FilterSelect } from './FilterSelect';

interface NewsletterFilterBarProps {
  filters: NewsletterFilterState;
  categories: readonly KnowledgeCategory[];
  resultCount: number;
  onChange: (patch: Partial<NewsletterFilterState>) => void;
  onReset: () => void;
  /** Opens the category/filter drawer on mobile. */
  onOpenMobileFilters: () => void;
}

/**
 * NewsletterFilterBar — the toolbar above the archive grid (Blueprint §16 search
 * filters, mirrors the KB `KbFilterBar`). Left: result count + active-filter
 * reset. Right: published-date and sort controls, a mobile-only category select,
 * plus a mobile "Filters" trigger for the category drawer. Category options
 * mirror the sidebar so both entry points stay in sync.
 */
export function NewsletterFilterBar({
  filters,
  categories,
  resultCount,
  onChange,
  onReset,
  onOpenMobileFilters,
}: NewsletterFilterBarProps) {
  const activeCount = countActiveNewsletterFilters(filters);

  const categoryOptions = [
    { value: '__all__', label: 'All categories' },
    ...categories.map((c) => ({ value: c.value, label: c.label })),
  ];

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3">
        <p className="text-sm text-foreground-muted">
          <span className="font-semibold text-foreground">{resultCount}</span>{' '}
          {resultCount === 1 ? 'issue' : 'issues'}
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
            <span className="ml-1 rounded-full bg-brand-500 px-1.5 text-2xs font-semibold text-primary-foreground">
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

        <FilterSelect<NewsletterDateFilter>
          label="Published"
          className="min-w-[8rem]"
          value={filters.date}
          active={filters.date !== 'any'}
          options={dateOptions}
          onChange={(value) => onChange({ date: value })}
        />
        <FilterSelect<NewsletterSort>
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
