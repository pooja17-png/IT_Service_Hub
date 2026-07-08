import { useMemo } from 'react';

import { useAlerts, useArticles, useNewsletters, useVideos } from '@/api/hooks';
import { PageContainer } from '@/components/common';
import { ErrorState } from '@/components/feedback';
import { useVideoProgress } from '@/hooks/useVideoProgress';
import type { UserProfile, VideoProgress } from '@/types';

import { AIAssistantCard } from './AIAssistantCard';
import { AlertsPanel } from './AlertsPanel';
import { DashboardHero } from './DashboardHero';
import { DashboardSkeleton } from './DashboardSkeleton';
import { KnowledgeSection } from './KnowledgeSection';
import { NewsSection } from './NewsSection';
import { QuickActions } from './QuickActions';
import { RecentActivity } from './RecentActivity';
import { RecommendedResources } from './RecommendedResources';
import { VideosSection } from './VideosSection';

interface DashboardViewProps {
  user: UserProfile;
}

/**
 * DashboardView — the user's personalized home (Blueprint §13.2). Composes the
 * AI-search hero, quick actions, and a two-column body: primary content (news,
 * knowledge, videos) beside a supporting rail (AI assistant, alerts, activity).
 *
 * Content is loaded from the real API (recent slices of each type); the combined
 * loading state drives the layout-matched skeleton to prevent shift, and an
 * error in any section surfaces a single recoverable ErrorState. Per-video watch
 * progress stays client-side (localStorage) via `useVideoProgress`.
 */
export function DashboardView({ user }: DashboardViewProps) {
  const articlesQuery = useArticles({ pageSize: 6 });
  const videosQuery = useVideos({ pageSize: 6 });
  const newslettersQuery = useNewsletters({ pageSize: 6 });
  const alertsQuery = useAlerts({ pageSize: 6 });
  const { progress: progressMap } = useVideoProgress();

  const articles = articlesQuery.data?.items ?? [];
  const videos = videosQuery.data?.items ?? [];
  const newsletters = newslettersQuery.data?.items ?? [];
  const alerts = alertsQuery.data?.items ?? [];

  const loading =
    articlesQuery.isLoading ||
    videosQuery.isLoading ||
    newslettersQuery.isLoading ||
    alertsQuery.isLoading;

  const isError =
    articlesQuery.isError ||
    videosQuery.isError ||
    newslettersQuery.isError ||
    alertsQuery.isError;

  // Adapt the localStorage progress map into the shape VideosSection expects.
  const videoProgress = useMemo<VideoProgress[]>(
    () => Object.entries(progressMap).map(([videoId, percent]) => ({ videoId, percent })),
    [progressMap],
  );

  const retry = () => {
    void articlesQuery.refetch();
    void videosQuery.refetch();
    void newslettersQuery.refetch();
    void alertsQuery.refetch();
  };

  if (isError) {
    return (
      <PageContainer size="wide">
        <ErrorState
          title="Couldn’t load your dashboard"
          description="We hit a problem reaching the content service. Please try again."
          onRetry={retry}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="flex flex-col gap-8">
          <DashboardHero user={user} />

          <QuickActions />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Primary column */}
            <div className="flex flex-col gap-8 lg:col-span-2">
              <NewsSection newsletters={newsletters} />
              <KnowledgeSection articles={articles} />
              <VideosSection videos={videos} progress={videoProgress} />
            </div>

            {/* Supporting rail */}
            <aside className="flex flex-col gap-6">
              <AIAssistantCard />
              <AlertsPanel alerts={alerts} />
              <RecommendedResources articles={articles} videos={videos} />
              <RecentActivity />
            </aside>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
