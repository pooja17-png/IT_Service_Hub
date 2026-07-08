import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Card, CardContent, CardHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

/**
 * Shared admin layout primitives — section headers, chart-card wrappers, and
 * compact metric tiles. Centralized so every Control Center surface shares the
 * same rhythm, spacing, and header treatment (Blueprint §19.1 predictability).
 */

interface SectionHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  className?: string;
}

/** A lightweight section title used between cards on a dashboard. */
export function SectionHeader({ title, description, icon: Icon, actions, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <div className="flex items-center gap-2.5">
        {Icon && (
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
          {description && <p className="text-sm text-foreground-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

interface ChartCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

/**
 * ChartCard — a Card pre-composed with a titled header and a body slot for a
 * chart. Keeps every analytics tile visually identical.
 */
export function ChartCard({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className,
  contentClassName,
}: ChartCardProps) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
              <Icon className="size-4" aria-hidden />
            </span>
          )}
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-foreground">{title}</h3>
            {description && <p className="text-xs text-foreground-muted">{description}</p>}
          </div>
        </div>
        {actions}
      </CardHeader>
      <CardContent className={cn('flex-1', contentClassName)}>{children}</CardContent>
    </Card>
  );
}

interface MetricTileProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  hint?: string;
  className?: string;
}

/** A compact stat tile for sub-metrics (e.g. inside the AI ops header). */
export function MetricTile({ label, value, icon: Icon, hint, className }: MetricTileProps) {
  return (
    <div className={cn('rounded-xl border border-border bg-surface p-4', className)}>
      <div className="flex items-center gap-2 text-foreground-muted">
        {Icon && <Icon className="size-4" aria-hidden />}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
      {hint && <p className="mt-0.5 text-2xs text-foreground-subtle">{hint}</p>}
    </div>
  );
}
