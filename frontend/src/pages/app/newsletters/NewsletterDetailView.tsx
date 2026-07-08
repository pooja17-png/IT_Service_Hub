import { ArrowLeft, Clock } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useArticles, useNewsletter, useVideos } from '@/api';
import { Breadcrumb, PageContainer } from '@/components/common';
import { EmptyState } from '@/components/feedback';
import { Button } from '@/components/ui';
import {
  AiActionButton,
  BookmarkButton,
  bodyToSections,
  RelatedResources,
  ShareButton,
  thumbnailTone,
} from '@/pages/app/_shared';
import { ROUTES } from '@/constants/routes';
import { useBookmarks } from '@/hooks/useBookmarks';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

import {
  ArticleDetailSkeletonFallback,
  NewsletterReader,
  TableOfContents,
} from './components';

/**
 * NewsletterDetailView — the dedicated newsletter reading page (Blueprint §14.3
 * readable long-form, §12.3 "AI is one action away"). A branded cover banner
 * heads the issue, followed by the AI/bookmark/share action row, a summary
 * callout, and a two-column read: the sectioned body on the left, a sticky rail
 * (table of contents, AI summarize panel, and the KEY cross-module rail of
 * related KB articles + training videos) on the right. A short skeleton pass
 * demonstrates the loading state; unknown ids resolve to a not-found state.
 */
export function NewsletterDetailView() {
  const { newsletterId } = useParams<{ newsletterId: string }>();
  const navigate = useNavigate();
  const { isBookmarked, toggle } = useBookmarks();

  const { data, isLoading, isError } = useNewsletter(newsletterId);
  const newsletter = data?.newsletter;

  // Real ids are UUIDs, so mock relation lookups fail — surface a small live
  // sample of articles/videos as "related" instead.
  const { data: relatedArticlesData } = useArticles({ pageSize: 6 });
  const { data: relatedVideosData } = useVideos({ pageSize: 6 });

  // Scroll to top when navigating between issues.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [newsletterId]);

  // The API returns the body as a plain-text/markdown-ish string; derive the
  // reader's sections (and thus the table of contents) from it.
  const sections = useMemo(() => (data ? bodyToSections(data.body) : []), [data]);
  // The TOC only lists sections that actually carry a heading (an untitled,
  // heading-less body collapses to a single section we omit from the navigator).
  const tocSections = useMemo(() => sections.filter((s) => s.heading.length > 0), [sections]);

  const related = useMemo(() => {
    const articles = (relatedArticlesData?.items ?? [])
      .filter((a) => a.governance.status === 'published')
      .slice(0, 3);
    const videos = (relatedVideosData?.items ?? []).slice(0, 3);
    return { articles, videos };
  }, [relatedArticlesData, relatedVideosData]);

  /** Open the AI Assistant with THIS newsletter as context (UI-only flow). */
  const askAi = () => {
    if (!newsletter) return;
    const params = new URLSearchParams({
      newsletterId: newsletter.id,
      q: `Summarize "${newsletter.title}": `,
    });
    void navigate(`${ROUTES.app.assistant}?${params.toString()}`);
  };

  if (isLoading) {
    return (
      <PageContainer>
        <ArticleDetailSkeletonFallback />
      </PageContainer>
    );
  }

  if (isError || !newsletter) {
    return (
      <PageContainer>
        <EmptyState
          title="Newsletter not found"
          description="This issue may have been moved, archived, or the link is incorrect."
          action={
            <Button asChild variant="secondary">
              <Link to={ROUTES.app.newsletters}>Back to Newsletters</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <article className="flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col gap-4">
          <Breadcrumb
            homePath={ROUTES.app.dashboard}
            items={[
              { label: 'Newsletters', path: ROUTES.app.newsletters },
              { label: newsletter.title },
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

          {/* Cover banner */}
          <div
            className={cn(
              'relative overflow-hidden rounded-2xl bg-gradient-to-br p-6 sm:p-8',
              thumbnailTone(newsletter.coverTone),
            )}
          >
            <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
            <div className="relative flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2 text-white">
                <span className="rounded-full bg-white/15 px-3 py-1 text-2xs font-semibold uppercase tracking-wide backdrop-blur-sm">
                  Issue #{newsletter.issueNumber}
                </span>
                <span className="rounded-full bg-black/25 px-3 py-1 text-2xs font-semibold uppercase tracking-wide backdrop-blur-sm">
                  {newsletter.category}
                </span>
              </div>
              <h1 className="max-w-3xl text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {newsletter.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-white/90">
                <span>{formatDate(newsletter.publishDate)}</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" aria-hidden />
                  {newsletter.readTimeMinutes} min read
                </span>
              </div>
            </div>
          </div>

          {/* Action row */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
            <AiActionButton variant="inline" label="Summarize newsletter" onClick={askAi} />
            <BookmarkButton
              variant="labelled"
              bookmarked={isBookmarked(newsletter.id)}
              onToggle={() => toggle(newsletter.id)}
              label={newsletter.title}
            />
            <ShareButton title={newsletter.title} />
          </div>
        </header>

        {/* Summary callout */}
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5 dark:border-brand-900 dark:bg-brand-950/40">
          <p className="text-sm leading-relaxed text-brand-800 dark:text-brand-100">
            {newsletter.summary}
          </p>
        </div>

        {/* Body + related rail */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_18rem]">
          <div className="min-w-0">
            <NewsletterReader sections={sections} />
          </div>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:h-fit">
            <TableOfContents sections={tocSections} />
            <AiActionButton
              variant="panel"
              label="Summarize newsletter"
              description="Get the key takeaways from this issue and jump straight to what matters to you."
              context={newsletter.title}
              onClick={askAi}
            />
            <RelatedResources articles={related.articles} videos={related.videos} />
          </aside>
        </div>
      </article>
    </PageContainer>
  );
}
