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
  className?: string;
}

/**
 * SectionHeader — the consistent title row above every dashboard section.
 * Centralizes the icon + title + optional "view all" affordance so all
 * sections share one rhythm (Blueprint §19.1 predictable layouts).
 */
export function SectionHeader({
  title,
  description,
  icon: Icon,
  viewAllHref,
  viewAllLabel = 'View all',
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <span className="bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300 flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Icon className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-foreground truncate text-lg font-semibold tracking-tight">{title}</h2>
          {description && <p className="text-foreground-muted truncate text-sm">{description}</p>}
        </div>
      </div>

      {viewAllHref && (
        <Link
          to={viewAllHref}
          className="group text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200 inline-flex shrink-0 items-center gap-1 text-sm font-medium transition-colors"
        >
          {viewAllLabel}
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      )}
    </div>
  );
}
