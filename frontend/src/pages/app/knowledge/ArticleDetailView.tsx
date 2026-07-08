import { ArrowLeft, Check, Share2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import {
  useArticle,
  useArticles,
  useMarkArticleHelpful,
  useRecordArticleView,
  useVideos,
} from '@/api';
import { Breadcrumb, PageContainer } from '@/components/common';
import { EmptyState } from '@/components/feedback';
import { Avatar, AvatarFallback, Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { formatDate, getInitials } from '@/lib/format';
import { bodyToBlocks } from '@/pages/app/_shared';
import type { KnowledgeArticle } from '@/types';

import {
  ArticleBody,
  ArticleDetailSkeleton,
  ArticleMeta,
  AskAiAboutArticle,
  BookmarkButton,
  HelpfulFeedback,
  RelatedContent,
} from './components';

/**
 * ArticleDetailView — the dedicated KB article page (Blueprint §13.2 S6a,
 * §14.3). Renders breadcrumb, header (title/category/author/freshness/meta),
 * the readable body (steps, notes, code, images), a related-content rail, and
 * the feedback/bookmark/share actions. A short skeleton pass demonstrates the
 * article-loading state. Unknown ids resolve to a helpful not-found state.
 */
export function ArticleDetailView() {
  const { articleId } = useParams<{ articleId: string }>();
  const navigate = useNavigate();
  const { isBookmarked, toggle } = useBookmarks();
  const { record } = useRecentlyViewed();

  const { data, isLoading, isError } = useArticle(articleId);
  const article = data?.article;
  const recordView = useRecordArticleView();
  const markHelpful = useMarkArticleHelpful();

  // Real ids are UUIDs, so mock relation lookups fail — surface a small live
  // sample of articles/videos as "related" instead (excluding the current one).
  const { data: relatedArticlesData } = useArticles({ pageSize: 6 });
  const { data: relatedVideosData } = useVideos({ pageSize: 6 });

  // Record the view exactly once per article id (fire-and-forget engagement).
  const viewedRef = useRef<string | null>(null);
  useEffect(() => {
    if (articleId && viewedRef.current !== articleId) {
      viewedRef.current = articleId;
      recordView.mutate(articleId);
    }
  }, [articleId, recordView]);

  // Scroll to top when navigating between articles (related-content clicks).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [articleId]);

  // Record the view so it surfaces in the KB "Recently viewed" discovery rail.
  useEffect(() => {
    if (article) record(article.id);
  }, [article, record]);

  /**
   * Open the AI Assistant with THIS article as context (UI-only flow). We pass
   * the article id plus a seeded question via query params — the same channel
   * the dashboard already uses for `?q=` — so when the assistant is built it can
   * hydrate the conversation from the article. No AI runs here yet.
   */
  const askAi = (target: KnowledgeArticle) => {
    const params = new URLSearchParams({
      articleId: target.id,
      q: `About "${target.title}": `,
    });
    void navigate(`${ROUTES.app.assistant}?${params.toString()}`);
  };

  // The API returns the body as a plain-text/markdown-ish string; render it as
  // paragraph (+ heading) blocks so ArticleBody keeps its existing typography.
  const blocks = useMemo(() => (data ? bodyToBlocks(data.body) : []), [data]);

  const related = useMemo(() => {
    const articles = (relatedArticlesData?.items ?? [])
      .filter((a) => a.id !== article?.id && a.governance.status === 'published')
      .slice(0, 3);
    const videos = (relatedVideosData?.items ?? []).slice(0, 3);
    return { articles, videos };
  }, [relatedArticlesData, relatedVideosData, article?.id]);

  if (isLoading) {
    return (
      <PageContainer>
        <ArticleDetailSkeleton />
      </PageContainer>
    );
  }

  if (isError || !article) {
    return (
      <PageContainer>
        <EmptyState
          title="Article not found"
          description="This article may have been moved, archived, or the link is incorrect."
          action={
            <Button asChild variant="secondary">
              <Link to={ROUTES.app.knowledge}>Back to Knowledge Base</Link>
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
              { label: 'Knowledge Base', path: ROUTES.app.knowledge },
              { label: article.category, path: ROUTES.app.knowledge },
              { label: article.title },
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
              {article.category}
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {article.title}
            </h1>
            <p className="max-w-2xl text-base text-foreground-muted">{article.summary}</p>
          </div>

          {/* Author + freshness + actions */}
          <div className="flex flex-col gap-4 border-y border-border py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="size-9">
                <AvatarFallback>{getInitials(article.author)}</AvatarFallback>
              </Avatar>
              <div className="text-sm">
                <p className="font-medium text-foreground">{article.author}</p>
                <p className="text-foreground-subtle">
                  Updated {formatDate(article.governance.updatedAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AskAiAboutArticle variant="inline" article={article} onAsk={askAi} />
              <BookmarkButton
                variant="labelled"
                bookmarked={isBookmarked(article.id)}
                onToggle={() => toggle(article.id)}
                label={article.title}
              />
              <ShareButton title={article.title} />
            </div>
          </div>

          <ArticleMeta article={article} />
        </header>

        {/* Body + related rail */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_18rem]">
          <div className="min-w-0">
            <ArticleBody blocks={blocks} />

            <div className="mt-10">
              <HelpfulFeedback onVote={(vote) => vote === 'up' && markHelpful.mutate(article.id)} />
            </div>
          </div>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:h-fit">
            <AskAiAboutArticle article={article} onAsk={askAi} />
            <RelatedContent articles={related.articles} videos={related.videos} alerts={[]} />
          </aside>
        </div>
      </article>
    </PageContainer>
  );
}

/** Share affordance — copies the current URL and confirms (UI-only). */
function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user dismissed the share sheet or clipboard is unavailable — no-op. */
    }
  };

  return (
    <Button
      variant="secondary"
      onClick={() => {
        void handleShare();
      }}
      leftIcon={copied ? <Check /> : <Share2 />}
    >
      {copied ? 'Copied' : 'Share'}
    </Button>
  );
}
