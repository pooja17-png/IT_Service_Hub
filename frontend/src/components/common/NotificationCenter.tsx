import { Bell, Check, Info, ShieldAlert, TriangleAlert } from 'lucide-react';

import { useAlerts } from '@/api/hooks';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AlertSeverity, AppNotification, NotificationLevel } from '@/types';

import { EmptyState } from '../feedback/EmptyState';

/**
 * NotificationCenter — the top-bar bell + panel (Blueprint §20.7). It surfaces
 * the most recent published IT alerts as notifications, derived live from the
 * `/alerts` feed. Alert severity maps to the notification level. There is no
 * per-user read/unread store yet, so the "unread" cue reflects recent alerts;
 * a mark-as-read endpoint would make this stateful.
 */

const levelIcon: Record<NotificationLevel, typeof Info> = {
  info: Info,
  success: Check,
  warning: TriangleAlert,
  critical: ShieldAlert,
};

const levelColor: Record<NotificationLevel, string> = {
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning-foreground',
  critical: 'text-danger',
};

/** Alert severity → notification level. */
const severityToLevel: Record<AlertSeverity, NotificationLevel> = {
  info: 'info',
  warning: 'warning',
  critical: 'critical',
};

export function NotificationCenter() {
  const { data } = useAlerts({ pageSize: 8, sort: 'updated_at', order: 'desc' });

  const notifications: AppNotification[] = (data?.items ?? []).map((alert) => ({
    id: alert.id,
    level: severityToLevel[alert.severity],
    title: alert.title,
    message: alert.summary,
    createdAt: alert.governance.updatedAt,
    // Treat active (non-resolved/completed) alerts as unread cues.
    read: alert.status === 'resolved' || alert.status === 'completed',
  }));
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications (${unreadCount} unread)`} className="relative">
          <Bell />
          {unreadCount > 0 && (
            <span
              className="absolute right-1.5 top-1.5 flex size-2 rounded-full bg-danger ring-2 ring-surface"
              aria-hidden
            />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold text-foreground">Notifications</span>
          {unreadCount > 0 && (
            <span className="text-xs text-foreground-muted">{unreadCount} unread</span>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={Bell} title="You’re all caught up" description="No new notifications." />
          </div>
        ) : (
          <ul className="max-h-96 overflow-y-auto py-1">
            {notifications.map((notification) => {
              const Icon = levelIcon[notification.level];
              return (
                <li key={notification.id}>
                  <div
                    className={cn(
                      'flex gap-3 px-4 py-3 transition-colors hover:bg-surface-muted',
                      !notification.read && 'bg-brand-50/40 dark:bg-brand-950/20',
                    )}
                  >
                    <Icon className={cn('mt-0.5 size-4 shrink-0', levelColor[notification.level])} aria-hidden />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{notification.title}</p>
                      <p className="mt-0.5 text-xs text-foreground-muted">{notification.message}</p>
                      <p className="mt-1 text-2xs text-foreground-subtle">
                        {formatRelativeTime(notification.createdAt)}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
