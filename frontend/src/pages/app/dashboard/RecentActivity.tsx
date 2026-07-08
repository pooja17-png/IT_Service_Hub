import { Bookmark, CheckCircle2, Eye, MessageSquare, Search, type LucideIcon } from 'lucide-react';

import { useMyActivity } from '@/api/hooks';
import { Skeleton } from '@/components/feedback';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { formatRelativeTime } from '@/lib/format';
import type { ActivityKind } from '@/types';

/** Icon + tint + verb per activity kind. */
const kindMeta: Record<ActivityKind, { icon: LucideIcon; verb: string; className: string }> = {
  viewed: { icon: Eye, verb: 'Viewed', className: 'bg-info-subtle text-info' },
  searched: { icon: Search, verb: 'Searched', className: 'bg-surface-muted text-foreground-muted' },
  bookmarked: { icon: Bookmark, verb: 'Bookmarked', className: 'bg-success-subtle text-success' },
  completed: { icon: CheckCircle2, verb: 'Completed', className: 'bg-success-subtle text-success' },
  asked: {
    icon: MessageSquare,
    verb: 'Asked AI',
    className: 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300',
  },
};

/**
 * RecentActivity — a compact timeline of the user's latest interactions, read
 * from the real activity feed (`useMyActivity`). Each entry pairs an
 * icon-tinted marker with a verb, the target, and a relative timestamp for a
 * lived-in, personal feel. Shows a friendly nudge when there's no activity yet.
 */
export function RecentActivity() {
  const { data, isLoading } = useMyActivity({ pageSize: 6 });
  const activity = data ?? [];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex gap-3">
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="mt-1.5 h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : activity.length === 0 ? (
          <p className="text-foreground-subtle py-4 text-center text-sm">
            No activity yet. Explore articles, videos and alerts and your recent actions will show
            up here.
          </p>
        ) : (
          <ol className="relative flex flex-col">
            {activity.map((entry, index) => {
              const { icon: Icon, verb, className } = kindMeta[entry.kind];
              const isLast = index === activity.length - 1;
              return (
                <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {/* Connector rail */}
                  {!isLast && (
                    <span
                      className="bg-border absolute top-8 left-[15px] h-[calc(100%-1.5rem)] w-px"
                      aria-hidden
                    />
                  )}
                  <span
                    className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ${className}`}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-foreground text-sm">
                      <span className="font-medium">{verb}</span>{' '}
                      <span className="text-foreground-muted">{entry.label}</span>
                    </p>
                    <p className="text-foreground-subtle mt-0.5 text-xs">
                      {entry.context ? `${entry.context} · ` : ''}
                      {formatRelativeTime(entry.at)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
