import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

import { Breadcrumb } from './Breadcrumb';

interface PageHeaderProps {
  title: string;
  description?: string | undefined;
  breadcrumbs?: readonly BreadcrumbItem[] | undefined;
  homePath?: string | undefined;
  /** Right-aligned actions (buttons, etc.). */
  actions?: ReactNode | undefined;
  className?: string | undefined;
}

/**
 * PageHeader — consistent page title block: optional breadcrumb, title,
 * description, and actions. Enforces information hierarchy across screens
 * (Blueprint §19.1 predictable layouts).
 */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  homePath,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('mb-6 flex flex-col gap-3', className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumb items={breadcrumbs} homePath={homePath} />
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-foreground-muted">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
