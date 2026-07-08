import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import type { ReactNode, ThHTMLAttributes } from 'react';

import { TableHead } from '@/components/ui';
import { cn } from '@/lib/utils';

export type SortDirection = 'asc' | 'desc';

export interface SortState<K extends string> {
  key: K;
  direction: SortDirection;
}

interface SortableHeadProps<K extends string> extends ThHTMLAttributes<HTMLTableCellElement> {
  sortKey: K;
  active: SortState<K>;
  onSort: (key: K) => void;
  children: ReactNode;
}

/**
 * SortableHead — a `TableHead` that toggles a column's sort on click, showing
 * the active direction with an arrow icon (Blueprint §20.7 "Tables: sortable").
 * Fully keyboard operable via the inner button.
 */
export function SortableHead<K extends string>({
  sortKey,
  active,
  onSort,
  children,
  className,
  ...props
}: SortableHeadProps<K>) {
  const isActive = active.key === sortKey;
  const Icon = !isActive ? ChevronsUpDown : active.direction === 'asc' ? ArrowUp : ArrowDown;

  return (
    <TableHead className={cn('p-0', className)} aria-sort={isActive ? (active.direction === 'asc' ? 'ascending' : 'descending') : 'none'} {...props}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="flex h-11 w-full items-center gap-1.5 px-4 text-left text-xs font-semibold uppercase tracking-wide text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {children}
        <Icon className={cn('size-3.5', isActive ? 'text-brand-600 dark:text-brand-300' : 'text-foreground-subtle/60')} aria-hidden />
      </button>
    </TableHead>
  );
}

/** Generic comparator that flips by direction; handles string & number keys. */
export function compareBy<T>(a: T, b: T, get: (item: T) => string | number, direction: SortDirection): number {
  const av = get(a);
  const bv = get(b);
  let result: number;
  if (typeof av === 'number' && typeof bv === 'number') result = av - bv;
  else result = String(av).localeCompare(String(bv));
  return direction === 'asc' ? result : -result;
}
