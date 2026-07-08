import { ArrowRight } from 'lucide-react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';

interface SectionHeaderProps {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  /** Optional "view all" destination rendered as a trailing link. */
  viewAllHref?: string;
  viewAllLabel?: string;
  /** Optional trailing custom node (e.g. a count chip) instead of a link. */
  trailing?: React.ReactNode;
  className?: string;
}

/**
 * SectionHeader — the consistent title row above content rails across the
 * Videos / Newsletters / Alerts modules. Mirrors the dashboard SectionHeader
 * rhythm so every "Recently added", "Most watched", "Latest issues" band shares
 * one visual language (Blueprint §19.1 predictable layouts).
 */
export function SectionHeader({
  title,
  description,
  icon: Icon,
  viewAllHref,
  viewAllLabel = 'View all',
  trailing,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
            <Icon className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">{title}</h2>
          {description && <p className="truncate text-sm text-foreground-muted">{description}</p>}
        </div>
      </div>

      {trailing}

      {viewAllHref && (
        <Link
          to={viewAllHref}
          className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
        >
          {viewAllLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
