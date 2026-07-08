import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui';

interface PaginationProps {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  /** Noun for the counted items, e.g. "users", "articles". */
  itemLabel?: string;
}

/**
 * Pagination — a compact, accessible pager for admin tables (Blueprint §20.7
 * "Tables: paginated"). Shows the visible range and prev/next controls.
 */
export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
  itemLabel = 'items',
}: PaginationProps) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-foreground-muted">
        Showing <span className="font-medium text-foreground">{from}</span>–
        <span className="font-medium text-foreground">{to}</span> of{' '}
        <span className="font-medium text-foreground">{total.toLocaleString()}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          leftIcon={<ChevronLeft />}
        >
          Previous
        </Button>
        <span className="px-1 text-sm tabular-nums text-foreground-muted">
          {page} / {pageCount}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          rightIcon={<ChevronRight />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
