import {
  AlertTriangle,
  ArrowRight,
  FilePlus2,
  Lightbulb,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { AdminInsight, InsightIcon, InsightTone } from '@/types';

const iconMap: Record<InsightIcon, LucideIcon> = {
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  lightbulb: Lightbulb,
  'alert-triangle': AlertTriangle,
  sparkles: Sparkles,
  users: Users,
  'file-plus': FilePlus2,
  target: Target,
};

const toneStyles: Record<
  InsightTone,
  { ring: string; iconWrap: string; chip: string }
> = {
  positive: {
    ring: 'border-success/30',
    iconWrap: 'bg-success-subtle text-success',
    chip: 'bg-success-subtle text-success',
  },
  attention: {
    ring: 'border-warning/40',
    iconWrap: 'bg-warning-subtle text-warning-foreground',
    chip: 'bg-warning-subtle text-warning-foreground',
  },
  opportunity: {
    ring: 'border-accent-300/60 dark:border-accent-700/60',
    iconWrap: 'bg-accent-50 text-accent-700 dark:bg-accent-900/30 dark:text-accent-200',
    chip: 'bg-accent-50 text-accent-700 dark:bg-accent-900/40 dark:text-accent-200',
  },
  neutral: {
    ring: 'border-border',
    iconWrap: 'bg-surface-muted text-foreground-muted',
    chip: 'bg-surface-muted text-foreground-muted',
  },
};

/**
 * InsightCard — a premium, AI-surfaced recommendation card. This is the element
 * that makes the Control Center feel *intelligent* rather than administrative
 * (Blueprint §3 closed loop, §17.3): a tone-accented icon, a headline, a plain
 * explanation, an optional metric chip, and an actionable CTA. Purely
 * presentational (UI-only actions in this sprint).
 */
export function InsightCard({ insight, onAction }: { insight: AdminInsight; onAction?: () => void }) {
  const Icon = iconMap[insight.icon];
  const styles = toneStyles[insight.tone];

  return (
    <article
      className={cn(
        'group flex flex-col gap-3 rounded-xl border bg-surface p-5 shadow-sm transition-shadow hover:shadow-md',
        styles.ring,
      )}
    >
      <div className="flex items-start gap-3">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', styles.iconWrap)}>
          <Icon className="size-[1.15rem]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-snug text-foreground">{insight.title}</h3>
            {insight.metric && (
              <span
                className={cn(
                  'shrink-0 rounded-full px-2 py-0.5 text-2xs font-semibold tabular-nums',
                  styles.chip,
                )}
              >
                {insight.metric}
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-foreground-muted">{insight.detail}</p>

      {insight.action && (
        <div className="mt-auto pt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onAction}
            className="-ml-2 h-8 text-brand-700 hover:text-brand-800 dark:text-brand-300"
            rightIcon={<ArrowRight className="transition-transform group-hover:translate-x-0.5" />}
          >
            {insight.action}
          </Button>
        </div>
      )}
    </article>
  );
}
