import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Building2,
  GraduationCap,
  Lightbulb,
  MessagesSquare,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react';

import { PageContainer } from '@/components/common';
import { Button } from '@/components/ui';
import { staggerContainer, staggerItem } from '@/lib/motion';
import {
  activeUsersSeries,
  aiUsageTrend,
  dailyPlatformUsage,
  dashboardInsights,
  departmentAdoption,
  kpiMetrics,
  knowledgeGapTrend,
  topSearches,
  videoCompletion,
} from '@/mocks';
import type { UserProfile } from '@/types';

import {
  AreaChart,
  ChartCard,
  ChartLegend,
  ColumnBars,
  InsightCard,
  KpiCard,
  LineChart,
  RankBars,
  SectionHeader,
  SingleLineChart,
} from '../_shared';
import { DashboardHero } from './DashboardHero';

/**
 * Executive Dashboard — the command center overview (Blueprint §13.3 S12). Not
 * a CRUD panel: a KPI wall, an AI-surfaced insights strip that reads like a
 * briefing, and a grid of premium charts covering usage, adoption, and gaps.
 * All data is mock; charts are dependency-free SVG (see `_shared/charts`).
 */
export function DashboardView({ user, today }: { user: UserProfile; today: string }) {
  return (
    <PageContainer size="wide">
      <div className="flex flex-col gap-8">
        <DashboardHero user={user} today={today} />

        {/* KPI wall */}
        <section aria-label="Key performance indicators">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {kpiMetrics.map((metric) => (
              <motion.div key={metric.id} variants={staggerItem}>
                <KpiCard metric={metric} />
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* Actionable insights */}
        <section aria-label="Actionable insights" className="flex flex-col gap-4">
          <SectionHeader
            icon={Lightbulb}
            title="Recommended actions"
            description="AI-surfaced signals worth acting on this week"
            actions={
              <Button variant="ghost" size="sm">
                View all
              </Button>
            }
          />
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {dashboardInsights.map((insight) => (
              <motion.div key={insight.id} variants={staggerItem} className="h-full">
                <InsightCard insight={insight} />
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* Charts */}
        <section aria-label="Platform analytics" className="flex flex-col gap-4">
          <SectionHeader
            icon={BarChart3}
            title="Platform intelligence"
            description="Usage, adoption, and knowledge-health trends"
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard
              title="AI usage trend"
              description="Conversations per day · last 14 days"
              icon={MessagesSquare}
              className="lg:col-span-2"
            >
              <SingleLineChart points={aiUsageTrend} name="Conversations" height={240} />
            </ChartCard>

            <ChartCard
              title="Active users"
              description="This week vs. last week"
              icon={Users}
              actions={<ChartLegend series={activeUsersSeries} />}
            >
              <LineChart series={activeUsersSeries} height={200} />
            </ChartCard>

            <ChartCard title="Daily platform usage" description="Sessions across the day" icon={Activity}>
              <AreaChart points={dailyPlatformUsage} height={200} />
            </ChartCard>

            <ChartCard title="Top searches" description="Highest-demand queries" icon={Search}>
              <RankBars data={topSearches} format="compact" />
            </ChartCard>

            <ChartCard
              title="Knowledge gap trend"
              description="Low-confidence & zero-result queries"
              icon={TrendingUp}
              actions={<ChartLegend series={knowledgeGapTrend} />}
            >
              <LineChart series={knowledgeGapTrend} height={200} />
            </ChartCard>

            <ChartCard title="Video completion" description="Completion rate by category" icon={GraduationCap}>
              <ColumnBars data={videoCompletion} height={190} />
            </ChartCard>

            <ChartCard title="Department adoption" description="Weekly-active penetration" icon={Building2}>
              <RankBars data={departmentAdoption} format="percent" />
            </ChartCard>
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
