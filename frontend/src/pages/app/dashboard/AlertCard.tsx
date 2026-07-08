import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AlertSeverityBadge } from '@/components/common';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants/routes';
import type { ITAlert } from '@/types';

interface AlertCardProps {
  alert: ITAlert;
}

/** Left accent rail keyed to severity — reinforces the badge, never color-only. */
const railBySeverity: Record<ITAlert['severity'], string> = {
  info: 'before:bg-info',
  warning: 'before:bg-warning',
  critical: 'before:bg-danger',
};

/**
 * AlertCard — a single active IT alert. Priority is shown with the shared
 * severity badge (icon + label + color, §27) and a matching left accent rail.
 * Includes a short description and a "View details" link into the alerts screen.
 */
export function AlertCard({ alert }: AlertCardProps) {
  return (
    <article
      className={cn(
        'border-border bg-surface relative overflow-hidden rounded-xl border p-4 pl-5 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md',
        'before:absolute before:inset-y-0 before:left-0 before:w-1',
        railBySeverity[alert.severity],
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <AlertSeverityBadge severity={alert.severity} />
        <span className="text-2xs text-foreground-subtle shrink-0">
          {formatRelativeTime(alert.activeFrom)}
        </span>
      </div>

      <h3 className="text-foreground mt-2.5 text-sm leading-snug font-semibold tracking-tight">
        {alert.title}
      </h3>
      <p className="text-foreground-muted mt-1 line-clamp-2 text-sm">{alert.summary}</p>

      <Link
        to={ROUTES.app.alerts}
        className="group text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200 mt-3 inline-flex items-center gap-1 text-xs font-medium transition-colors"
      >
        View details
        <ArrowRight
          className="size-3.5 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </article>
  );
}
