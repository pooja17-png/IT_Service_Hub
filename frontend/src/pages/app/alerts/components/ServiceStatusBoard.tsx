import { Activity, CheckCircle2, TriangleAlert } from 'lucide-react';

import { Card } from '@/components/ui';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ServiceStatus } from '@/types';

import { serviceHealthMeta } from '../alert-config';
import { ServiceHealthIndicator } from './AlertBadges';

interface ServiceStatusBoardProps {
  services: readonly ServiceStatus[];
  className?: string;
}

/**
 * ServiceStatusBoard — the signature "Service Status" panel of the notification
 * center (Blueprint §13.2). A prominent aggregate header states whether all
 * systems are operational or how many are affected, then a responsive grid lists
 * every monitored service with a colored health dot + icon + label (never color
 * alone, §27), a short detail, and the last-updated time. Always visible so the
 * operational picture is the first thing users read.
 */
export function ServiceStatusBoard({ services, className }: ServiceStatusBoardProps) {
  const affected = services.filter((s) => s.health !== 'operational');
  const allOperational = affected.length === 0;

  const AggregateIcon = allOperational ? CheckCircle2 : TriangleAlert;
  const headline = allOperational
    ? 'All systems operational'
    : `${affected.length} ${affected.length === 1 ? 'service' : 'services'} affected`;

  return (
    <Card className={cn('overflow-hidden', className)}>
      {/* Aggregate header */}
      <div className="flex items-center justify-between gap-4 border-b border-border p-5">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-xl',
              allOperational ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-foreground',
            )}
          >
            <AggregateIcon className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-foreground">{headline}</h2>
            <p className="mt-0.5 text-xs text-foreground-subtle">
              Monitoring {services.length} {services.length === 1 ? 'service' : 'services'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
          <Activity className="size-3.5" aria-hidden />
          Live status
        </span>
      </div>

      {/* Service grid */}
      <ul className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
        {services.map((service) => (
          <li
            key={service.id}
            className="flex flex-col gap-2 bg-surface p-4 transition-colors hover:bg-surface-muted/60"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    'inline-block size-2.5 shrink-0 rounded-full',
                    serviceHealthMeta[service.health].dotClass,
                  )}
                  aria-hidden
                />
                <span className="truncate text-sm font-semibold text-foreground">
                  {service.name}
                </span>
              </div>
              <ServiceHealthIndicator health={service.health} />
            </div>
            <p className="text-xs text-foreground-muted">{service.detail}</p>
            <p className="text-2xs text-foreground-subtle">
              Updated {formatRelativeTime(service.updatedAt)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
