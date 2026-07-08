import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { AlertStatus, ServiceHealth } from '@/types';

import { alertStatusMeta, serviceHealthMeta } from '../alert-config';

/**
 * Alert badge components — the JSX renderers for the domain → visual maps in
 * `alert-config`. Following the shared `StatusBadge` pattern EXACTLY (icon +
 * label + Badge variant, never color alone) so status and health stay
 * accessible (Blueprint §27). Kept in their own file so the config module stays
 * pure and Fast Refresh works cleanly.
 */

/** AlertStatusBadge — operational lifecycle pill (icon + label + variant). §27. */
export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const { label, variant, icon: Icon } = alertStatusMeta[status];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {label}
    </Badge>
  );
}

interface ServiceHealthIndicatorProps {
  health: ServiceHealth;
  className?: string;
}

/**
 * ServiceHealthIndicator — a colored status dot + icon + label. Combines all
 * three cues so health reads at a glance yet stays accessible (§27).
 */
export function ServiceHealthIndicator({ health, className }: ServiceHealthIndicatorProps) {
  const { label, icon: Icon, dotClass } = serviceHealthMeta[health];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', className)}>
      <span className={cn('inline-block size-2 shrink-0 rounded-full', dotClass)} aria-hidden />
      <Icon className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden />
      <span className="text-foreground-muted">{label}</span>
    </span>
  );
}
