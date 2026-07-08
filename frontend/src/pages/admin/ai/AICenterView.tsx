import {
  BadgeCheck,
  BookMarked,
  Bot,
  Clock,
  Database,
  Gauge,
  MessageSquare,
  RefreshCw,
  Server,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAiAnalytics, useReindex } from '@/api/hooks';
import { PageContainer, PageHeader } from '@/components/common';
import { ErrorState, Skeleton } from '@/components/feedback';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { formatCompactNumber } from '@/lib/format';
import {
  aiConversationTrend,
  aiProviders,
  aiRatingTrend,
  aiSourceUsage,
  mostRecommendedVideos,
  mostUsedArticles,
} from '@/mocks';
import type { KnowledgeUnitType } from '@/types';

import {
  AreaChart,
  ChartCard,
  ChartLegend,
  DonutChart,
  LineChart,
  MetricTile,
  RankBars,
  SectionHeader,
} from '../_shared';
import { ProviderCard } from './ProviderCard';

const sourceLabels: Record<KnowledgeUnitType, string> = {
  article: 'Knowledge articles',
  video: 'Training videos',
  alert: 'IT alerts',
  newsletter: 'Newsletters',
};

/**
 * AI Management Center — the AI operations dashboard (Blueprint §5). Surfaces
 * conversation volume, popular & failed questions, low-confidence responses,
 * detected knowledge gaps, feedback ratios, source usage, response time, and a
 * (non-functional) future-provider configuration panel. Reads as an ops
 * console: every number implies an action.
 */
export function AICenterView() {
  const { data: analytics, isLoading, isError, refetch } = useAiAnalytics();
  const reindex = useReindex();

  const handleReindex = () => {
    reindex.mutate(undefined, {
      onSuccess: (result) =>
        toast.success(`Index rebuilt — ${result.sources} sources, ${result.chunks} chunks.`),
      onError: () => toast.error('Couldn’t rebuild the index. Please try again.'),
    });
  };

  return (
    <PageContainer size="wide">
      <PageHeader
        title="AI Management Center"
        description="Monitor the grounded assistant — usage, quality, knowledge gaps, and feedback."
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<RefreshCw />}
              onClick={handleReindex}
              disabled={reindex.isPending}
            >
              {reindex.isPending ? 'Rebuilding…' : 'Rebuild index'}
            </Button>
            <Button variant="secondary" size="md" leftIcon={<Bot />}>
              Assistant settings
            </Button>
          </>
        }
      />

      {/* Snapshot — real AI analytics. */}
      {isError ? (
        <ErrorState className="mb-6" title="Couldn’t load AI analytics" onRetry={() => void refetch()} />
      ) : isLoading || !analytics ? (
        <div
          className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6"
          aria-busy="true"
          aria-label="Loading AI analytics"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-xl border border-border bg-surface p-4">
              <Skeleton className="mb-3 size-8 rounded-lg" />
              <Skeleton className="mb-2 h-6 w-16" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          <MetricTile label="Questions" value={formatCompactNumber(analytics.totalQuestions)} icon={MessageSquare} hint="All time" />
          <MetricTile label="Answer rate" value={`${Math.round(analytics.answerRate * 100)}%`} icon={ThumbsUp} />
          <MetricTile label="Refused" value={formatCompactNumber(analytics.refused)} icon={ThumbsDown} />
          <MetricTile label="Avg. response" value={`${(analytics.avgResponseMs / 1000).toFixed(2)}s`} icon={Clock} />
          <MetricTile label="Avg. confidence" value={analytics.avgConfidence.toFixed(2)} icon={Gauge} />
          <MetricTile label="Vector store" value={formatCompactNumber(analytics.vectorStoreSize)} icon={Database} hint="Indexed chunks" />
        </div>
      )}

      {/* Trends */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard
          title="Conversation trends"
          description="Daily AI conversations · last 14 days"
          icon={TrendingUp}
          className="lg:col-span-2"
        >
          <AreaChart points={aiConversationTrend} height={230} />
        </ChartCard>
        <ChartCard
          title="Feedback"
          description="Positive vs. negative ratings"
          icon={ThumbsUp}
          actions={<ChartLegend series={aiRatingTrend} />}
        >
          <LineChart series={aiRatingTrend} height={190} />
        </ChartCard>
      </div>

      {/* Questions */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="size-4 text-brand-600 dark:text-brand-300" aria-hidden /> Popular questions
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col divide-y divide-border pt-0">
            {(analytics?.popularQuestions ?? []).map((q, i) => (
              <div key={`${q.question}-${i}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{q.question}</p>
                </div>
                <span className="w-14 shrink-0 text-right text-sm tabular-nums text-foreground-muted">
                  {formatCompactNumber(q.count)}
                </span>
              </div>
            ))}
            {!isLoading && (analytics?.popularQuestions.length ?? 0) === 0 && (
              <p className="py-6 text-center text-sm text-foreground-subtle">No questions recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ThumbsDown className="size-4 text-danger" aria-hidden /> Failed &amp; low-confidence
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col divide-y divide-border pt-0">
            {(analytics?.failedQuestions ?? []).map((q, i) => (
              <div key={`${q.question}-${i}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{q.question}</p>
                </div>
                <span className="w-14 shrink-0 text-right text-sm tabular-nums text-foreground-muted">
                  {formatCompactNumber(q.count)}
                </span>
              </div>
            ))}
            {!isLoading && (analytics?.failedQuestions.length ?? 0) === 0 && (
              <p className="py-6 text-center text-sm text-foreground-subtle">No failed questions — nice.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Gaps + sources */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="size-4 text-warning-foreground" aria-hidden /> Knowledge gaps
            </CardTitle>
            <Badge variant="warning">{analytics?.knowledgeGaps.length ?? 0} detected</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-0">
            {(analytics?.knowledgeGaps ?? []).map((gap, i) => (
              <div key={`${gap.question}-${i}`} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{gap.question}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-foreground-subtle">Asked</p>
                    <p className="text-sm font-semibold tabular-nums text-foreground">{gap.timesAsked}</p>
                  </div>
                  <div className="w-24">
                    <p className="mb-1 text-2xs text-foreground-subtle">Best match {Math.round(gap.avgTopScore * 100)}%</p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-danger" style={{ width: `${gap.avgTopScore * 100}%` }} />
                    </div>
                  </div>
                  <Button variant="tertiary" size="sm">
                    Create
                  </Button>
                </div>
              </div>
            ))}
            {!isLoading && (analytics?.knowledgeGaps.length ?? 0) === 0 && (
              <p className="py-6 text-center text-sm text-foreground-subtle">No knowledge gaps detected.</p>
            )}
          </CardContent>
        </Card>

        <ChartCard title="Source usage" description="Where answers are grounded" icon={BookMarked}>
          <DonutChart
            data={aiSourceUsage.map((s) => ({ label: sourceLabels[s.type], value: s.citations }))}
            centerValue={formatCompactNumber(aiSourceUsage.reduce((s, u) => s + u.citations, 0))}
            centerLabel="citations"
          />
        </ChartCard>
      </div>

      {/* Most used content */}
      <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Most-used articles" description="Cited most often in answers" icon={BadgeCheck}>
          <RankBars data={mostUsedArticles} format="compact" />
        </ChartCard>
        <ChartCard title="Most-recommended videos" description="Suggested most often by the assistant" icon={BadgeCheck}>
          <RankBars data={mostRecommendedVideos} format="compact" />
        </ChartCard>
      </div>

      {/* Provider config */}
      <section aria-label="AI providers" className="flex flex-col gap-4">
        <SectionHeader
          icon={Server}
          title="AI provider configuration"
          description="Future provider options — switching is not enabled in this release"
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {aiProviders.map((p) => (
            <ProviderCard key={p.id} provider={p} />
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
