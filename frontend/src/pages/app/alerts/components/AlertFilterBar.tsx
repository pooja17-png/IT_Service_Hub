import { SlidersHorizontal, X } from 'lucide-react';

import { Button } from '@/components/ui';

import {
  countActiveAlertFilters,
  dateOptions,
  kindOptions,
  priorityOptions,
  sortOptions,
  type AlertDateFilter,
  type AlertFilterState,
  type AlertKindFilter,
  type AlertPriorityFilter,
  type AlertSort,
} from '../alert-filters';
import { FilterSelect } from './FilterSelect';

interface AlertFilterBarProps {
  filters: AlertFilterState;
  categories: readonly string[];
  resultCount: number;
  onChange: (patch: Partial<AlertFilterState>) => void;
  onReset: () => void;
  /** Opens the category/filter drawer on mobile. */
  onOpenMobileFilters: () => void;
}

/**
 * AlertFilterBar — the toolbar above the results list (Blueprint §16 search
 * filters). Left: result count + active-filter reset chip. Right: priority,
 * type, date, and sort controls, plus a mobile "Filters" trigger for the
 * category drawer. Mirrors the Knowledge Base `KbFilterBar` so both modules
 * share one filtering language.
 */
export function AlertFilterBar({
  filters,
  categories,
  resultCount,
  onChange,
  onReset,
  onOpenMobileFilters,
}: AlertFilterBarProps) {
  const activeCount = countActiveAlertFilters(filters);

  const categoryOptions = [
    { value: '__all__', label: 'All categories' },
    ...categories.map((c) => ({ value: c, label: c })),
  ];

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3">
        <p className="text-sm text-foreground-muted">
          <span className="font-semibold text-foreground">{resultCount}</span>{' '}
          {resultCount === 1 ? 'alert' : 'alerts'}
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

        {/* Category select — surfaced on tablet+ where there's room */}
        <FilterSelect
          label="Category"
          className="hidden min-w-[9rem] sm:block lg:hidden"
          value={filters.category ?? '__all__'}
          active={filters.category !== null}
          options={categoryOptions}
          onChange={(value) => onChange({ category: value === '__all__' ? null : value })}
        />

        <FilterSelect<AlertPriorityFilter>
          label="Priority"
          className="min-w-[8rem]"
          value={filters.priority}
          active={filters.priority !== 'any'}
          options={priorityOptions}
          onChange={(value) => onChange({ priority: value })}
        />
        <FilterSelect<AlertKindFilter>
          label="Type"
          className="min-w-[8rem]"
          value={filters.kind}
          active={filters.kind !== 'all'}
          options={kindOptions}
          onChange={(value) => onChange({ kind: value })}
        />
        <FilterSelect<AlertDateFilter>
          label="Date"
          className="min-w-[8rem]"
          value={filters.date}
          active={filters.date !== 'any'}
          options={dateOptions}
          onChange={(value) => onChange({ date: value })}
        />
        <FilterSelect<AlertSort>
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
