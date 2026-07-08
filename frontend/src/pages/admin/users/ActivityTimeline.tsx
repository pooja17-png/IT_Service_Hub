import {
  ArrowDown,
  BookOpen,
  CheckCircle2,
  LogIn,
  Search,
  ShieldCheck,
  Sparkles,
  TicketX,
  Video,
  type LucideIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import type { AdminActivityKind, TimelineEvent } from '@/types';

const kindConfig: Record<AdminActivityKind, { icon: LucideIcon; tint: string }> = {
  login: { icon: LogIn, tint: 'bg-info-subtle text-info' },
  search: { icon: Search, tint: 'bg-surface-muted text-foreground-muted' },
  article: { icon: BookOpen, tint: 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300' },
  video: { icon: Video, tint: 'bg-accent-50 text-accent-700 dark:bg-accent-900/30 dark:text-accent-200' },
  ai: { icon: Sparkles, tint: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200' },
  'ai-solution': { icon: ShieldCheck, tint: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200' },
  alert: { icon: ShieldCheck, tint: 'bg-warning-subtle text-warning-foreground' },
  resolved: { icon: CheckCircle2, tint: 'bg-success-subtle text-success' },
  'no-ticket': { icon: TicketX, tint: 'bg-success-subtle text-success' },
};

/**
 * ActivityTimeline — the enterprise "self-service journey" timeline (Blueprint
 * §3 / §33.1 golden path). Renders the login → search → read → watch → ask AI →
 * resolved → no-ticket arc as a connected vertical rail, making the deflection
 * story legible at a glance. The closing "No ticket raised" node is emphasized
 * as the value moment.
 */
export function ActivityTimeline({ events }: { events: readonly TimelineEvent[] }) {
  return (
    <ol className="relative flex flex-col">
      {events.map((event, i) => {
        const { icon: Icon, tint } = kindConfig[event.kind];
        const isLast = i === events.length - 1;
        const isValueMoment = event.kind === 'no-ticket';

        return (
          <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
            {/* Connector rail */}
            {!isLast && (
              <span className="absolute left-[1.125rem] top-10 h-[calc(100%-1.5rem)] w-px bg-border" aria-hidden />
            )}

            <span
              className={cn(
                'relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full ring-4 ring-surface',
                tint,
              )}
            >
              <Icon className="size-[1.05rem]" aria-hidden />
            </span>

            <div
              className={cn(
                'min-w-0 flex-1 rounded-lg border px-4 py-2.5',
                isValueMoment
                  ? 'border-success/30 bg-success-subtle/50'
                  : 'border-border bg-surface',
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium text-foreground">{event.label}</p>
                <time className="shrink-0 text-xs tabular-nums text-foreground-subtle">{event.time}</time>
              </div>
              {event.detail && <p className="mt-0.5 truncate text-xs text-foreground-muted">{event.detail}</p>}
            </div>
          </li>
        );
      })}

      {/* Terminal marker */}
      <li className="flex items-center gap-2 pl-1 text-xs text-foreground-subtle">
        <ArrowDown className="size-3.5" aria-hidden />
        Journey complete · issue self-resolved
      </li>
    </ol>
  );
}
