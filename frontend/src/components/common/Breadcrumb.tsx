import { ChevronRight, Home } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

interface BreadcrumbProps {
  items: readonly BreadcrumbItem[];
  /** Path for the leading home icon. */
  homePath?: string | undefined;
  className?: string | undefined;
}

/**
 * Breadcrumb — orientation for deep content (KB article, video), per
 * Blueprint §12.3. The last item is the current page (no link) and is marked
 * aria-current. Rendered as a semantic <nav> ordered list.
 */
export function Breadcrumb({ items, homePath, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn('text-sm', className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-foreground-muted">
        {homePath && (
          <>
            <li>
              <Link
                to={homePath}
                className="flex items-center rounded transition-colors hover:text-foreground"
                aria-label="Home"
              >
                <Home className="size-4" />
              </Link>
            </li>
            {items.length > 0 && <ChevronRight className="size-3.5 text-foreground-subtle" aria-hidden />}
          </>
        )}

        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <Fragment key={`${item.label}-${index}`}>
              <li>
                {isLast || !item.path ? (
                  <span aria-current="page" className="font-medium text-foreground">
                    {item.label}
                  </span>
                ) : (
                  <Link to={item.path} className="rounded transition-colors hover:text-foreground">
                    {item.label}
                  </Link>
                )}
              </li>
              {!isLast && <ChevronRight className="size-3.5 text-foreground-subtle" aria-hidden />}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
