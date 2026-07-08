import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Gauge,
  Mail,
  MessageSquare,
  Minus,
  ShieldCheck,
  Smile,
  Ticket,
  Timer,
  UserCheck,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react';

import { Card } from '@/components/ui';
import { cn } from '@/lib/utils';
import { formatCompactNumber } from '@/lib/format';
import type { KpiIcon, KpiMetric } from '@/types';

import { Sparkline } from './charts';

const iconMap: Record<KpiIcon, LucideIcon> = {
  users: Users,
  'user-check': UserCheck,
  messages: MessageSquare,
  book: BookOpen,
  video: Video,
  mail: Mail,
  bell: Bell,
  'shield-check': ShieldCheck,
  smile: Smile,
  ticket: Ticket,
  timer: Timer,
  gauge: Gauge,
};

function formatValue(metric: KpiMetric): string {
  switch (metric.format) {
    case 'percent':
      return `${metric.value}%`;
    case 'minutes':
      return `${metric.value}m`;
    case 'money':
      return `$${formatCompactNumber(metric.value)}`;
    default:
      return metric.value >= 10000 ? formatCompactNumber(metric.value) : metric.value.toLocaleString();
  }
}

/**
 * KpiCard — an executive-grade metric tile: icon, big value, a trend chip whose
 * color reflects whether the movement is *good* (not just up/down), a sparkline,
 * and a caption. The core building block of the Executive Dashboard KPI wall.
 * Trend meaning is always shown with an arrow + sign, never color alone (§27).
 */
export function KpiCard({ metric }: { metric: KpiMetric }) {
  const Icon = iconMap[metric.icon];
  const isGood =
    metric.trend === 'flat'
      ? null
      : metric.higherIsBetter
        ? metric.trend === 'up'
        : metric.trend === 'down';

  const TrendIcon = metric.trend === 'up' ? ArrowUpRight : metric.trend === 'down' ? ArrowDownRight : Minus;
  const sparkTone = isGood === null ? 'neutral' : isGood ? 'positive' : 'negative';

  return (
    <Card interactive className="relative flex flex-col gap-4 overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
          <Icon className="size-5" aria-hidden />
        </div>
        <div
          className={cn(
            'flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold',
            isGood === null && 'bg-surface-muted text-foreground-muted',
            isGood === true && 'bg-success-subtle text-success',
            isGood === false && 'bg-danger-subtle text-danger',
          )}
        >
          <TrendIcon className="size-3.5" aria-hidden />
          <span className="tabular-nums">
            {metric.change > 0 ? '+' : ''}
            {metric.change}%
          </span>
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-foreground-muted">{metric.label}</p>
        <p className="mt-0.5 text-3xl font-semibold tracking-tight text-foreground">{formatValue(metric)}</p>
      </div>

      <div className="flex items-end justify-between gap-3">
        <span className="text-2xs text-foreground-subtle">{metric.caption}</span>
        <Sparkline values={metric.spark} tone={sparkTone} className="h-8 w-24" />
      </div>
    </Card>
  );
}
