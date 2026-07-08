import { Link } from 'react-router-dom';
import { Activity, Building2, Flame, LifeBuoy, TrendingUp, Trophy } from 'lucide-react';

import { useUsers } from '@/api/hooks';
import { PageContainer, PageHeader } from '@/components/common';
import { ErrorState } from '@/components/feedback';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { formatRelativeTime } from '@/lib/format';
import { activeUsersSeries, departmentAdoption } from '@/mocks';
import type { ManagedUser } from '@/types';

import { ChartCard, ChartLegend, LineChart, MetricTile, RankBars, UserAvatar } from '../_shared';

/**
 * User Activity — an org-wide engagement command view (Blueprint §3, §17). This
 * is deliberately *insight-first*, not a raw log: it highlights who's thriving,
 * who needs help, which departments lead adoption, and the live activity pulse —
 * the "intelligent, not administrative" mandate.
 */
export function ActivityOverviewView() {
  const { data, isError, refetch } = useUsers({ pageSize: 100 });
  const managedUsers = data?.items ?? [];

  const active = managedUsers.filter((u) => u.status === 'active');
  const topEngaged = [...active].sort((a, b) => b.engagementScore - a.engagementScore).slice(0, 5);
  const needHelp = active.filter((u) => u.needsAssistance);
  const totalConversations = managedUsers.reduce((s, u) => s + u.aiConversations, 0);
  const totalAvoided = managedUsers.reduce((s, u) => s + u.ticketsAvoided, 0);

  const departmentRank = departmentAdoption;

  // A live feed synthesised from the most-recently-active users.
  const feed = [...active]
    .sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime())
    .slice(0, 6);

  const feedActions = ['asked the AI about VPN access', 'opened “Reset password”', 'watched an MFA video', 'searched “software install”', 'resolved an issue via AI', 'read the June IT digest'];

  if (isError) {
    return (
      <PageContainer size="wide">
        <PageHeader
          title="User Activity"
          description="Engagement, adoption, and self-service behavior across the organisation."
        />
        <ErrorState title="Couldn’t load user activity" onRetry={() => void refetch()} />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      <PageHeader
        title="User Activity"
        description="Engagement, adoption, and self-service behavior across the organisation."
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Active today" value="3,187" icon={Activity} hint="+8.6% vs average" />
        <MetricTile label="AI conversations" value={totalConversations.toLocaleString()} icon={TrendingUp} hint="Lifetime, sampled cohort" />
        <MetricTile label="Tickets avoided" value={totalAvoided.toLocaleString()} icon={LifeBuoy} hint="Estimated, cohort" />
        <MetricTile label="Need assistance" value={needHelp.length.toLocaleString()} icon={Flame} hint="Flagged for follow-up" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Active users trend */}
        <ChartCard
          title="Active users"
          description="Daily active — this week vs. last"
          icon={Activity}
          className="lg:col-span-2"
          actions={<ChartLegend series={activeUsersSeries} />}
        >
          <LineChart series={activeUsersSeries} height={240} />
        </ChartCard>

        {/* Department adoption */}
        <ChartCard title="Department adoption" description="Weekly-active penetration" icon={Building2}>
          <RankBars data={departmentRank} format="percent" />
        </ChartCard>

        {/* Most engaged */}
        <Card className="lg:col-span-1">
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <Trophy className="size-4 text-brand-600 dark:text-brand-300" aria-hidden />
            <CardTitle className="text-base">Most engaged users</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 pt-0">
            {topEngaged.map((u, i) => (
              <UserRow key={u.id} user={u} rank={i + 1} metric={`${u.engagementScore} score`} />
            ))}
          </CardContent>
        </Card>

        {/* Needs assistance — the "highlight users who frequently need help" insight */}
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <LifeBuoy className="size-4 text-warning-foreground" aria-hidden />
            <CardTitle className="text-base">Users who need assistance</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 pt-0">
            <p className="mb-2 text-xs text-foreground-muted">
              High question volume, low self-resolution — candidates for proactive outreach or training.
            </p>
            {needHelp.map((u) => (
              <UserRow key={u.id} user={u} metric={`${u.aiConversations} chats`} attention />
            ))}
            {needHelp.length === 0 && <p className="py-4 text-sm text-foreground-subtle">No one flagged right now.</p>}
          </CardContent>
        </Card>

        {/* Live activity pulse */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success/60" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              Live activity
            </CardTitle>
            <Button variant="ghost" size="sm">
              View all
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-0">
            {feed.map((u, i) => (
              <div key={u.id} className="flex items-center gap-3">
                <UserAvatar name={u.name} avatarUrl={u.avatarUrl} className="size-8" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-foreground">
                    <span className="font-medium">{u.name.split(' ')[0]}</span>{' '}
                    <span className="text-foreground-muted">{feedActions[i % feedActions.length]}</span>
                  </p>
                  <p className="text-2xs text-foreground-subtle">{formatRelativeTime(u.lastActiveAt)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}

function UserRow({
  user,
  rank,
  metric,
  attention = false,
}: {
  user: ManagedUser;
  rank?: number;
  metric: string;
  attention?: boolean;
}) {
  return (
    <Link
      to={ROUTES.admin.user(user.id)}
      className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-muted"
    >
      {rank !== undefined && (
        <span className="w-4 text-center text-sm font-semibold tabular-nums text-foreground-subtle">{rank}</span>
      )}
      <UserAvatar name={user.name} avatarUrl={user.avatarUrl} className="size-8" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
        <p className="truncate text-xs text-foreground-subtle">{user.department}</p>
      </div>
      <Badge variant={attention ? 'warning' : 'neutral'} className="shrink-0">
        {metric}
      </Badge>
    </Link>
  );
}
