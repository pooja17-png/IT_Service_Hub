import {
  Activity,
  Bell,
  Building2,
  CalendarRange,
  Mail,
  Search,
  ShieldCheck,
  ThumbsDown,
  TicketX,
  TrendingUp,
  Users,
  Video,
} from 'lucide-react';

import { useAnalyticsSummary } from '@/api/hooks';
import { PageContainer, PageHeader } from '@/components/common';
import { ErrorState, Skeleton } from '@/components/feedback';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import {
  alertReach,
  departmentUsage,
  leastHelpfulArticles,
  monthlyUsage,
  mostUsedArticles,
  newsletterEngagement,
  platformAdoptionTrend,
  searchTrends,
  ticketReductionTrend,
  videoCompletion,
  weeklyGrowth,
} from '@/mocks';

import {
  AreaChart,
  ChartCard,
  ChartLegend,
  ColumnBars,
  LineChart,
  MetricTile,
  RankBars,
  SectionHeader,
  SingleLineChart,
} from '../_shared';

/**
 * Enterprise Analytics — premium leadership dashboards (Blueprint §17). The
 * proactive-IT engine: adoption, department usage, search trends, content
 * performance (most/least helpful), video completion, newsletter engagement,
 * alert reach, self-service rate, estimated ticket reduction, and growth.
 * Every dashboard answers a decision (§17.3), not vanity metrics.
 */
export function AnalyticsView() {
  const { data: summary, isLoading, isError, refetch } = useAnalyticsSummary();
  const events = summary ?? [];
  const maxCount = events.reduce((m, e) => Math.max(m, e.count), 0);

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Enterprise Analytics"
        description="Adoption, deflection, and content performance across the platform."
        actions={
          <>
            <Button variant="secondary" size="md" leftIcon={<CalendarRange />}>
              Last 7 months
            </Button>
            <Button variant="secondary" size="md">
              Export
            </Button>
          </>
        }
      />

      {/* Live event summary — real analytics events emitted by the platform. */}
      <section aria-label="Live event summary" className="mb-6 flex flex-col gap-4">
        <SectionHeader icon={Activity} title="Live event summary" description="Real event counts recorded across the platform" />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Events by type</CardTitle>
          </CardHeader>
          <CardContent>
            {isError ? (
              <ErrorState title="Couldn’t load live events" onRetry={() => void refetch()} />
            ) : isLoading ? (
              <ul className="flex flex-col gap-3" aria-busy="true" aria-label="Loading events">
                {Array.from({ length: 6 }, (_, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <Skeleton className="h-3.5 w-40 shrink-0" />
                    <Skeleton className="h-2 flex-1 rounded-full" />
                    <Skeleton className="h-3.5 w-10 shrink-0" />
                  </li>
                ))}
              </ul>
            ) : events.length === 0 ? (
              <p className="py-6 text-center text-sm text-foreground-muted">No events recorded yet.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {events.map((e) => (
                  <li key={e.name} className="flex items-center gap-3">
                    <span className="w-40 shrink-0 truncate text-sm text-foreground" title={e.name}>
                      {e.name}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${maxCount > 0 ? (e.count / maxCount) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-sm tabular-nums text-foreground-muted">
                      {e.count.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Headline outcomes */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Self-service rate" value="78.4%" icon={ShieldCheck} hint="+5.3 pts vs. last month" />
        <MetricTile label="Tickets prevented" value="12,960" icon={TicketX} hint="Estimated, last 30 days" />
        <MetricTile label="Monthly active" value="8,420" icon={Users} hint="+4.0% MoM" />
        <MetricTile label="Weekly growth" value="+8.6%" icon={TrendingUp} hint="WoW active users" />
      </div>

      {/* Adoption + deflection */}
      <section aria-label="Adoption" className="mb-6 flex flex-col gap-4">
        <SectionHeader icon={TrendingUp} title="Platform adoption" description="Growth in active employees over time" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <ChartCard
            title="Adoption trend"
            description="Weekly vs. monthly active users"
            icon={Users}
            className="lg:col-span-2"
            actions={<ChartLegend series={platformAdoptionTrend} />}
          >
            <LineChart series={platformAdoptionTrend} height={230} />
          </ChartCard>
          <ChartCard title="Weekly growth" description="Week-over-week %" icon={TrendingUp}>
            <ColumnBars data={weeklyGrowth.map((p) => ({ label: p.label, value: p.value }))} format="percent" height={200} />
          </ChartCard>

          <ChartCard
            title="Estimated ticket reduction"
            description="Tickets prevented vs. raised"
            icon={TicketX}
            className="lg:col-span-2"
            actions={<ChartLegend series={ticketReductionTrend} />}
          >
            <LineChart series={ticketReductionTrend} height={220} />
          </ChartCard>
          <ChartCard title="Monthly usage" description="Total conversations / month" icon={CalendarRange}>
            <AreaChart points={monthlyUsage} height={200} />
          </ChartCard>
        </div>
      </section>

      {/* Usage breakdowns */}
      <section aria-label="Usage" className="mb-6 flex flex-col gap-4">
        <SectionHeader icon={Building2} title="Usage & search" description="Where and what employees engage with" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <ChartCard title="Department usage" description="Weekly-active penetration" icon={Building2}>
            <RankBars data={departmentUsage} format="percent" />
          </ChartCard>
          <ChartCard
            title="Search trends"
            description="Total vs. zero-result searches"
            icon={Search}
            className="lg:col-span-2"
            actions={<ChartLegend series={searchTrends} />}
          >
            <LineChart series={searchTrends} height={210} />
          </ChartCard>
        </div>
      </section>

      {/* Content performance */}
      <section aria-label="Content performance" className="mb-6 flex flex-col gap-4">
        <SectionHeader
          icon={ThumbsDown}
          title="Content performance"
          description="What's working — and what needs attention"
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard title="Most-viewed articles" description="Highest traffic" icon={TrendingUp}>
            <RankBars data={mostUsedArticles} format="compact" />
          </ChartCard>
          <ChartCard
            title="Least-helpful articles"
            description="Low helpfulness — candidates for a rewrite"
            icon={ThumbsDown}
          >
            <RankBars data={leastHelpfulArticles} format="percent" valueLabel="helpful" />
          </ChartCard>
          <ChartCard title="Video completion" description="Completion rate by category" icon={Video}>
            <ColumnBars data={videoCompletion} height={200} />
          </ChartCard>
          <ChartCard title="Newsletter engagement" description="Open rate by issue" icon={Mail}>
            <ColumnBars data={newsletterEngagement} format="percent" height={200} />
          </ChartCard>
        </div>
      </section>

      {/* Reach */}
      <section aria-label="Reach" className="flex flex-col gap-4">
        <SectionHeader icon={Bell} title="Alert reach & self-service" description="Communication reach and resolution" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <ChartCard title="Alert reach" description="Employees reached per alert" icon={Bell} className="lg:col-span-2">
            <RankBars data={alertReach} format="compact" />
          </ChartCard>
          <ChartCard title="Self-service rate" description="Trend to North-Star" icon={ShieldCheck}>
            <SingleLineChart
              points={[
                { label: 'M1', value: 69 },
                { label: 'M2', value: 71 },
                { label: 'M3', value: 72.5 },
                { label: 'M4', value: 74 },
                { label: 'M5', value: 75.8 },
                { label: 'M6', value: 77.1 },
                { label: 'M7', value: 78.4 },
              ]}
              name="Self-service rate"
              height={200}
            />
          </ChartCard>
        </div>
      </section>
    </PageContainer>
  );
}
