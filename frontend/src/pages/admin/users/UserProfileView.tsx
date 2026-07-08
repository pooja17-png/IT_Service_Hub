import {
  Bell,
  BookOpen,
  Clock,
  Mail,
  MapPin,
  MessagesSquare,
  Monitor,
  Search,
  TicketX,
  Video,
  Bookmark,
  Building2,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';
import { useParams } from 'react-router-dom';

import { useUsers } from '@/api/hooks';
import { PageContainer, PageHeader } from '@/components/common';
import { EmptyState } from '@/components/feedback';
import { Badge, Card, CardContent, CardHeader, CardTitle, Separator } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { formatDate, formatRelativeTime } from '@/lib/format';
import { getUserActivity } from '@/mocks';
import type { KnowledgeUnitType, UserActivitySummary } from '@/types';

import { AccountStatusBadge, MetricTile, RoleBadge, UserAvatar } from '../_shared';
import { ActivityTimeline } from './ActivityTimeline';

const savedIcon: Record<KnowledgeUnitType, typeof BookOpen> = {
  article: BookOpen,
  video: Video,
  alert: Bell,
  newsletter: Mail,
};

const summaryTiles: { key: keyof UserActivitySummary; label: string; icon: typeof MessagesSquare; format?: 'minutes' }[] = [
  { key: 'aiConversations', label: 'AI conversations', icon: MessagesSquare },
  { key: 'articlesViewed', label: 'Articles viewed', icon: BookOpen },
  { key: 'videosWatched', label: 'Videos watched', icon: Video },
  { key: 'alertsViewed', label: 'Alerts viewed', icon: Bell },
  { key: 'searches', label: 'Searches', icon: Search },
  { key: 'sessionMinutes', label: 'Session time', icon: Clock, format: 'minutes' },
  { key: 'issuesResolved', label: 'Issues resolved', icon: CheckCircle2 },
  { key: 'ticketsAvoided', label: 'Tickets avoided', icon: TicketX },
];

/**
 * User Profile & Activity — a detailed per-user view (Blueprint §13.3 → §3
 * admin). Personal info, account status, rolled-up engagement metrics, the
 * enterprise activity timeline (the deflection journey), login/device history,
 * search history, and saved items. Purely presentational over mock activity.
 */
export function UserProfileView() {
  const { userId = '' } = useParams();
  const { data, isLoading } = useUsers({ pageSize: 100 });
  const user = data?.items.find((u) => u.id === userId);

  if (!user) {
    if (isLoading) {
      return (
        <PageContainer>
          <PageHeader
            title="User profile"
            breadcrumbs={[{ label: 'User Management', path: ROUTES.admin.users }, { label: 'Profile' }]}
            homePath={ROUTES.admin.dashboard}
          />
          <EmptyState title="Loading…" description="Fetching this user’s profile." />
        </PageContainer>
      );
    }
    return (
      <PageContainer>
        <PageHeader
          title="User not found"
          breadcrumbs={[{ label: 'User Management', path: ROUTES.admin.users }, { label: 'Profile' }]}
          homePath={ROUTES.admin.dashboard}
        />
        <EmptyState title="We couldn’t find that user" description="They may have been deleted or the link is out of date." />
      </PageContainer>
    );
  }

  const detail = getUserActivity(user.id);

  const fmt = (key: keyof UserActivitySummary): string => {
    const value = detail.summary[key];
    if (key === 'sessionMinutes') {
      const h = Math.floor(value / 60);
      return h > 0 ? `${h}h ${value % 60}m` : `${value}m`;
    }
    return value.toLocaleString();
  };

  return (
    <PageContainer size="wide">
      <PageHeader
        title={user.name}
        breadcrumbs={[{ label: 'User Management', path: ROUTES.admin.users }, { label: user.name }]}
        homePath={ROUTES.admin.dashboard}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left rail: identity + sessions + saved */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <UserAvatar name={user.name} avatarUrl={user.avatarUrl} className="size-16" />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-foreground">{user.name}</h2>
                  <p className="truncate text-sm text-foreground-muted">{user.jobTitle}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <RoleBadge role={user.role} />
                    <AccountStatusBadge status={user.status} />
                  </div>
                </div>
              </div>

              <Separator className="my-5" />

              <dl className="flex flex-col gap-3 text-sm">
                {[
                  { icon: Mail, label: 'Email', value: user.email },
                  { icon: Building2, label: 'Department', value: user.department },
                  { icon: Briefcase, label: 'Team', value: user.team },
                  { icon: MapPin, label: 'Location', value: user.location },
                  { icon: Clock, label: 'Member since', value: formatDate(user.createdAt) },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3">
                    <Icon className="mt-0.5 size-4 shrink-0 text-foreground-subtle" aria-hidden />
                    <div className="min-w-0">
                      <dt className="text-xs text-foreground-subtle">{label}</dt>
                      <dd className="truncate text-foreground">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Monitor className="size-4 text-foreground-muted" aria-hidden /> Login &amp; devices
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-0">
              {detail.sessions.map((s) => (
                <div key={s.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-sm font-medium text-foreground">
                      {s.device}
                      {s.current && (
                        <Badge variant="success" className="px-1.5 py-0 text-2xs">
                          Current
                        </Badge>
                      )}
                    </p>
                    <p className="truncate text-xs text-foreground-muted">
                      {s.browser} · {s.location}
                    </p>
                    <p className="text-2xs text-foreground-subtle">IP {s.ip}</p>
                  </div>
                  <time className="shrink-0 text-xs text-foreground-subtle">{formatRelativeTime(s.at)}</time>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bookmark className="size-4 text-foreground-muted" aria-hidden /> Saved items
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 pt-0">
              {detail.savedItems.map((item) => {
                const Icon = savedIcon[item.type];
                return (
                  <div key={item.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-surface-muted">
                    <span className="flex size-8 items-center justify-center rounded-md bg-surface-muted text-foreground-muted">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm text-foreground">{item.title}</p>
                      <p className="text-2xs capitalize text-foreground-subtle">
                        {item.type} · saved {formatRelativeTime(item.savedAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Right: metrics + timeline + search history */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {summaryTiles.slice(0, 4).map(({ key, label, icon }) => (
              <MetricTile key={key} label={label} value={fmt(key)} icon={icon} />
            ))}
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Activity timeline</CardTitle>
              <Badge variant="success">
                <TicketX className="size-3" aria-hidden />
                Ticket avoided
              </Badge>
            </CardHeader>
            <CardContent>
              <p className="mb-5 text-sm text-foreground-muted">
                A representative self-service session — the assistant resolved the issue end-to-end, so no ticket
                was raised.
              </p>
              <ActivityTimeline events={detail.timeline} />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-4">
              {summaryTiles.slice(4).map(({ key, label, icon }) => (
                <MetricTile key={key} label={label} value={fmt(key)} icon={icon} />
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Search className="size-4 text-foreground-muted" aria-hidden /> Search history
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-0">
                {detail.searchHistory.map((term) => (
                  <span
                    key={term}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-3 py-1 text-xs text-foreground-muted"
                  >
                    <Search className="size-3" aria-hidden />
                    {term}
                  </span>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
