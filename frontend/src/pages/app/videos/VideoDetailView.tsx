import { ArrowLeft, Check, Clock, Eye, GraduationCap, Play } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useArticles, useRecordVideoView, useVideo, useVideos } from '@/api';
import { Breadcrumb, PageContainer } from '@/components/common';
import { EmptyState } from '@/components/feedback';
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { useVideoProgress } from '@/hooks/useVideoProgress';
import { formatCompactNumber, formatDuration, getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  AiActionButton,
  BookmarkButton,
  DifficultyBadge,
  RelatedResources,
  ShareButton,
  thumbnailTone,
} from '@/pages/app/_shared';
import { estimatedLearningMinutes } from '@/types';

import { VideoDetailSkeleton } from './components/VideoSkeletons';

/**
 * VideoDetailView — the dedicated training-video page (Blueprint §14.3, §12.3).
 * Renders breadcrumb + back, the header (category/title/summary + AI, bookmark,
 * and share actions), a large branded video-player placeholder, a tabbed body
 * (Overview with learning objectives, plus the searchable-style Transcript), and
 * a sticky sidebar whose AI panel and cross-module "Related resources" rail link
 * a video to real Knowledge Base articles and sibling videos. A short skeleton
 * pass demonstrates loading; unknown ids resolve to a helpful not-found state.
 */
export function VideoDetailView() {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const { isBookmarked, toggle } = useBookmarks();
  const { record } = useRecentlyViewed();
  const { getPercent, setPercent } = useVideoProgress();

  const { data: video, isLoading, isError } = useVideo(videoId);
  const recordView = useRecordVideoView();

  // Real ids are UUIDs, so mock relation lookups fail — surface a small live
  // sample of videos/articles as "related" instead (excluding the current video).
  const { data: relatedVideosData } = useVideos({ pageSize: 6 });
  const { data: relatedArticlesData } = useArticles({ pageSize: 6 });

  // Record the view exactly once per video id (fire-and-forget engagement).
  const viewedRef = useRef<string | null>(null);
  useEffect(() => {
    if (videoId && viewedRef.current !== videoId) {
      viewedRef.current = videoId;
      recordView.mutate(videoId);
    }
  }, [videoId, recordView]);

  // Scroll to top when navigating between videos (related-content clicks).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [videoId]);

  // Record the view so it surfaces in the "Recently viewed" discovery rails.
  useEffect(() => {
    if (video) record(video.id);
  }, [video, record]);

  const related = useMemo(() => {
    const videos = (relatedVideosData?.items ?? []).filter((v) => v.id !== video?.id).slice(0, 3);
    const articles = (relatedArticlesData?.items ?? [])
      .filter((a) => a.governance.status === 'published')
      .slice(0, 3);
    return { articles, videos };
  }, [relatedVideosData, relatedArticlesData, video?.id]);

  if (isLoading) {
    return (
      <PageContainer>
        <VideoDetailSkeleton />
      </PageContainer>
    );
  }

  if (isError || !video) {
    return (
      <PageContainer>
        <EmptyState
          title="Video not found"
          description="This training video may have been moved, unpublished, or the link is incorrect."
          action={
            <Button asChild variant="secondary">
              <Link to={ROUTES.app.videos}>Back to Training Videos</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const percent = getPercent(video.id);
  const learningMinutes = estimatedLearningMinutes(video);

  /**
   * Open the AI Assistant with THIS video as context (UI-only flow). We pass the
   * video id plus a seeded question via query params — the same channel the KB
   * article page uses — so the assistant can hydrate from the video later. No AI
   * runs here yet.
   */
  const askAi = () => {
    const params = new URLSearchParams({
      videoId: video.id,
      q: `About "${video.title}": `,
    });
    void navigate(`${ROUTES.app.assistant}?${params.toString()}`);
  };

  /** UI-only "watched" affordance — marks the video complete (no real playback). */
  const markWatched = () => setPercent(video.id, 100);

  return (
    <PageContainer>
      <article className="flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col gap-4">
          <Breadcrumb
            homePath={ROUTES.app.dashboard}
            items={[
              { label: 'Training Videos', path: ROUTES.app.videos },
              { label: video.category, path: ROUTES.app.videos },
              { label: video.title },
            ]}
          />

          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 w-fit"
            onClick={() => {
              void navigate(-1);
            }}
            leftIcon={<ArrowLeft />}
          >
            Back
          </Button>

          <div className="flex flex-col gap-3">
            <Badge variant="brand" className="w-fit">
              {video.category}
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {video.title}
            </h1>
            <p className="max-w-2xl text-base text-foreground-muted">{video.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AiActionButton variant="inline" label="Ask AI about this video" onClick={askAi} />
            <BookmarkButton
              variant="labelled"
              bookmarked={isBookmarked(video.id)}
              onToggle={() => toggle(video.id, 'video')}
              label={video.title}
            />
            <ShareButton title={video.title} />
          </div>
        </header>

        {/* Video player placeholder */}
        <button
          type="button"
          onClick={markWatched}
          aria-label={`Play ${video.title}`}
          className={cn(
            'group relative block aspect-video w-full overflow-hidden rounded-2xl bg-gradient-to-br text-left',
            thumbnailTone(video.thumbnailUrl),
          )}
        >
          <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
          <div className="absolute inset-0 grid place-items-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
              <Play className="size-9 translate-x-0.5 fill-current" aria-hidden />
            </span>
          </div>

          {/* Overlays */}
          <span className="absolute left-3 top-3">
            <DifficultyBadge difficulty={video.difficulty} />
          </span>
          {percent >= 100 && (
            <span className="absolute right-3 top-3">
              <Badge variant="success">
                <Check className="size-3" aria-hidden />
                Watched
              </Badge>
            </span>
          )}
          <span className="text-2xs absolute bottom-3 right-3 rounded-md bg-black/55 px-2 py-0.5 font-medium text-white">
            {formatDuration(video.durationSeconds)}
          </span>
        </button>

        {/* Body + sidebar rail */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_18rem]">
          <div className="min-w-0">
            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-border pb-5">
              <span className="inline-flex items-center gap-1.5 text-sm text-foreground-muted">
                <Clock className="size-4 text-foreground-subtle" aria-hidden />
                {formatDuration(video.durationSeconds)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm text-foreground-muted">
                <GraduationCap className="size-4 text-foreground-subtle" aria-hidden />
                {learningMinutes} min learning
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm text-foreground-muted">
                <Eye className="size-4 text-foreground-subtle" aria-hidden />
                {formatCompactNumber(video.views)} views
              </span>
              <DifficultyBadge difficulty={video.difficulty} />
              <span className="inline-flex items-center gap-2">
                <Avatar className="size-6">
                  <AvatarFallback className="text-[0.625rem]">
                    {getInitials(video.instructor)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium text-foreground">{video.instructor}</span>
              </span>
            </div>

            {/* Tabs: Overview + Transcript */}
            <Tabs defaultValue="overview" className="mt-6">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="transcript">Transcript</TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <div className="flex flex-col gap-6">
                  <p className="text-base leading-relaxed text-foreground-muted">{video.summary}</p>

                  {video.learningObjectives && video.learningObjectives.length > 0 && (
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        What you&apos;ll learn
                      </h2>
                      <ul className="mt-3 flex flex-col gap-2.5">
                        {video.learningObjectives.map((objective) => (
                          <li key={objective} className="flex items-start gap-2.5 text-sm text-foreground-muted">
                            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-subtle text-success">
                              <Check className="size-3.5" aria-hidden />
                            </span>
                            <span>{objective}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="transcript">
                <ol className="flex flex-col gap-1">
                  {video.transcript.map((segment) => (
                    <li
                      key={segment.startSeconds}
                      className="flex gap-4 rounded-lg px-2 py-2 transition-colors hover:bg-surface-muted"
                    >
                      <span className="shrink-0 pt-0.5 font-mono text-xs tabular-nums text-brand-600 dark:text-brand-300">
                        {formatDuration(segment.startSeconds)}
                      </span>
                      <p className="text-sm leading-relaxed text-foreground-muted">{segment.text}</p>
                    </li>
                  ))}
                </ol>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:h-fit">
            <AiActionButton
              variant="panel"
              label="Ask AI about this video"
              description="Get grounded answers, a quick recap, or the exact step you need — sourced from this video."
              context={video.title}
              onClick={askAi}
            />
            <RelatedResources articles={related.articles} videos={related.videos} />
          </aside>
        </div>
      </article>
    </PageContainer>
  );
}
