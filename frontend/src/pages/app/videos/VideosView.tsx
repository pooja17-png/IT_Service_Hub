import { motion } from 'framer-motion';
import { Clock, GraduationCap, Search, Sparkles, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useCategories, useVideos } from '@/api';
import { PageContainer } from '@/components/common';
import { EmptyState, ErrorState } from '@/components/feedback';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { staggerContainer } from '@/lib/motion';
import { useVideoProgress } from '@/hooks/useVideoProgress';
import { ContentHero } from '@/pages/app/_shared';
import type { TrainingVideo } from '@/types';

import {
  ContinueLearning,
  FeaturedVideo,
  VideoCard,
  VideoCategorySidebar,
  VideoFilterBar,
  VideoGridSkeleton,
  VideoRail,
} from './components';
import {
  applyVideoFilters,
  countActiveVideoFilters,
  defaultVideoFilters,
  type VideoFilterState,
} from './video-filters';

const HERO_PLACEHOLDERS = [
  'Search training videos…',
  'MFA setup',
  'VPN on macOS',
  'Outlook rules',
] as const;

/**
 * VideosView — the enterprise learning portal (Blueprint §13.2, §14.3). A
 * premium search hero anchors the page; beneath it a discovery experience
 * (featured video, "Continue learning", and curated rails) invites browsing
 * until the learner expresses intent. Once a query or filter is active, the view
 * switches to a category-sidebar + filter-bar + results-grid browse mode that
 * mirrors the Knowledge Base exactly. Bookmarks and watch progress come from the
 * shared UI-only hooks; filtering runs over the mock corpus via pure helpers.
 */
export function VideosView() {
  const [filters, setFilters] = useState<VideoFilterState>(defaultVideoFilters);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useVideos({ pageSize: 100 });
  const videos = useMemo(() => data?.items ?? [], [data]);
  const { data: videoCategories = [] } = useCategories();

  const { isBookmarked, toggle, count: bookmarkCount, bookmarkIds } = useBookmarks();
  // Videos bookmark against the 'video' content type on the server.
  const toggleVideo = (id: string) => toggle(id, 'video');
  const { getPercent } = useVideoProgress();
  const isDesktop = useMediaQuery('(min-width: 64rem)');

  const loading = isLoading;

  const patchFilters = (patch: Partial<VideoFilterState>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  const results = useMemo(
    () => applyVideoFilters({ videos, filters, bookmarkIds }),
    [videos, filters, bookmarkIds],
  );

  /**
   * Browse mode = the user has expressed intent (a query or any active filter).
   * Until then we stay on the discovery landing. A bare sort keeps discovery
   * visible; the sidebar quick-views intentionally trigger browse via category
   * or the bookmarks filter (same contract as the KB).
   */
  const browseMode =
    filters.query.trim().length > 0 || countActiveVideoFilters(filters) > 0;

  const resetFilters = () =>
    setFilters((prev) => ({ ...defaultVideoFilters, query: prev.query }));

  const publishedVideos = useMemo(
    () => videos.filter((v) => v.governance.status === 'published'),
    [videos],
  );

  /** Most-viewed published video headlines the discovery landing. */
  const featured = useMemo<TrainingVideo | undefined>(
    () => [...publishedVideos].sort((a, b) => b.views - a.views)[0],
    [publishedVideos],
  );

  const recentlyAdded = useMemo(
    () =>
      [...publishedVideos]
        .sort(
          (a, b) =>
            new Date(b.governance.updatedAt).getTime() -
            new Date(a.governance.updatedAt).getTime(),
        )
        .slice(0, 3),
    [publishedVideos],
  );

  const mostWatched = useMemo(
    () =>
      [...publishedVideos]
        .filter((v) => v.id !== featured?.id)
        .sort((a, b) => b.views - a.views)
        .slice(0, 3),
    [publishedVideos, featured],
  );

  /** A curated "recommended" mix: beginner-friendly essentials across topics. */
  const recommended = useMemo(
    () =>
      publishedVideos
        .filter((v) => v.difficulty === 'beginner' && v.id !== featured?.id)
        .slice(0, 3),
    [publishedVideos, featured],
  );

  const activeCategoryLabel = videoCategories.find((c) => c.value === filters.category)?.label;

  const emptyState = useMemo(() => {
    if (filters.bookmarkedOnly && bookmarkCount === 0) {
      return {
        title: 'No bookmarked videos yet',
        description:
          'Bookmark a training video to build your own learning shortlist — it will show up here.',
      };
    }
    if (filters.query.trim()) {
      return {
        title: `No videos for “${filters.query.trim()}”`,
        description: 'Try a different search, adjust your filters, or ask the AI Assistant.',
      };
    }
    if (activeCategoryLabel) {
      return {
        title: `No videos in ${activeCategoryLabel}`,
        description: 'Try a different category or clear your filters to see everything.',
      };
    }
    return {
      title: 'No videos match your filters',
      description: 'Adjust or clear your filters to see more training videos.',
    };
  }, [filters.bookmarkedOnly, filters.query, activeCategoryLabel, bookmarkCount]);

  const sidebar = (
    <VideoCategorySidebar
      categories={videoCategories}
      activeCategory={filters.category}
      onCategoryChange={(category) => patchFilters({ category })}
      sort={filters.sort}
      onSortChange={(sort) => patchFilters({ sort })}
      bookmarkedOnly={filters.bookmarkedOnly}
      onBookmarkedOnlyChange={(bookmarkedOnly) => patchFilters({ bookmarkedOnly })}
      bookmarkCount={bookmarkCount}
    />
  );

  if (isError) {
    return (
      <PageContainer size="wide">
        <ErrorState
          title="Couldn’t load training videos"
          description="We couldn’t reach the learning portal. Please try again."
          onRetry={() => void refetch()}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      <div className="flex flex-col gap-10">
        {/* Hero: the primary visual focus + wired search */}
        <ContentHero
          eyebrowIcon={GraduationCap}
          eyebrow="Enterprise learning portal"
          title="Grow your"
          accent="IT skills"
          subtitle="Guided, on-demand training with searchable transcripts — from security essentials to power-user productivity."
          query={filters.query}
          onQueryChange={(query) => patchFilters({ query })}
          placeholders={HERO_PLACEHOLDERS}
          resultCount={results.length}
          resultNoun="video"
        />

        {/* Discovery landing (browse-first) OR the search/filter results view */}
        {!browseMode ? (
          loading ? (
            <VideoGridSkeleton count={3} />
          ) : (
            <div className="flex flex-col gap-12">
              {featured && (
                <FeaturedVideo
                  video={featured}
                  bookmarked={isBookmarked(featured.id)}
                  onToggleBookmark={() => toggleVideo(featured.id)}
                />
              )}

              <ContinueLearning videos={publishedVideos} getProgress={getPercent} />

              <VideoRail
                title="Recently added"
                description="Fresh training, just published"
                icon={Clock}
                videos={recentlyAdded}
                isBookmarked={isBookmarked}
                onToggleBookmark={toggleVideo}
                getProgress={getPercent}
              />

              <VideoRail
                title="Most watched"
                description="What your colleagues are learning"
                icon={TrendingUp}
                videos={mostWatched}
                isBookmarked={isBookmarked}
                onToggleBookmark={toggleVideo}
                getProgress={getPercent}
              />

              <VideoRail
                title="Recommended for you"
                description="Beginner-friendly essentials to start with"
                icon={Sparkles}
                videos={recommended}
                isBookmarked={isBookmarked}
                onToggleBookmark={toggleVideo}
                getProgress={getPercent}
              />

              {/* Category chip row */}
              <section>
                <h2 className="mb-4 text-lg font-semibold tracking-tight text-foreground">
                  Browse by category
                </h2>
                <div className="flex flex-wrap gap-2">
                  {videoCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => patchFilters({ category: category.value })}
                      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground-muted transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 dark:hover:border-brand-800 dark:hover:bg-brand-950/40 dark:hover:text-brand-200"
                    >
                      {category.label}
                      <span className="text-xs tabular-nums text-foreground-subtle">
                        {category.count}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[16rem_1fr]">
            {isDesktop && (
              <aside className="sticky top-24 hidden h-fit lg:block">{sidebar}</aside>
            )}

            <div className="flex min-w-0 flex-col gap-5">
              <VideoFilterBar
                filters={filters}
                categories={videoCategories}
                resultCount={results.length}
                onChange={patchFilters}
                onReset={resetFilters}
                onOpenMobileFilters={() => setMobileFiltersOpen(true)}
              />

              {loading ? (
                <VideoGridSkeleton count={6} />
              ) : results.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title={emptyState.title}
                  description={emptyState.description}
                />
              ) : (
                <motion.div
                  key={`${filters.category}-${filters.sort}-${filters.query}`}
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                >
                  {results.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      bookmarked={isBookmarked(video.id)}
                      onToggleBookmark={() => toggleVideo(video.id)}
                      progress={getPercent(video.id)}
                    />
                  ))}
                </motion.div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile filters drawer (categories + quick views) */}
      <Drawer open={mobileFiltersOpen && !isDesktop} onOpenChange={setMobileFiltersOpen}>
        <DrawerContent className="max-w-xs">
          <div className="flex h-full flex-col">
            <div className="border-b border-border p-5 pr-14">
              <DrawerTitle>Filters</DrawerTitle>
              {countActiveVideoFilters(filters) > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300"
                >
                  Reset all filters
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-5">{sidebar}</div>
          </div>
        </DrawerContent>
      </Drawer>
    </PageContainer>
  );
}
