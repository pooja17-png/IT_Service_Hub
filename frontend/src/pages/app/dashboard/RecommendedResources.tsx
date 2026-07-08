import { BookOpen, Mail, Sparkles, Video, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import type { KnowledgeArticle, KnowledgeUnitType, RecommendedResource, TrainingVideo } from '@/types';

/** Icon per knowledge-unit type. */
const unitIcon: Record<KnowledgeUnitType, LucideIcon> = {
  article: BookOpen,
  video: Video,
  newsletter: Mail,
  alert: Sparkles,
};

/** Route into the matching detail page for a recommendation. */
function hrefFor(resource: RecommendedResource): string {
  switch (resource.unitType) {
    case 'article':
      return ROUTES.app.knowledgeArticle(resource.id);
    case 'video':
      return ROUTES.app.video(resource.id);
    case 'newsletter':
      return ROUTES.app.newsletter(resource.id);
    case 'alert':
      return ROUTES.app.alerts;
  }
}

interface RecommendedResourcesProps {
  articles: readonly KnowledgeArticle[];
  videos: readonly TrainingVideo[];
}

/**
 * RecommendedResources — a "recommended for you" list derived from real content.
 * There is no dedicated recommendation endpoint yet, so we surface a small,
 * blended slice of the freshest articles and videos and present them with a
 * lightweight reason. Each row links into its detail page. Renders nothing when
 * there's no content to recommend, keeping the rail graceful.
 */
export function RecommendedResources({ articles, videos }: RecommendedResourcesProps) {
  const resources = useMemo<RecommendedResource[]>(() => {
    const fromArticles: RecommendedResource[] = articles.slice(0, 3).map((article) => ({
      id: article.id,
      title: article.title,
      reason: `Popular in ${article.category}`,
      unitType: 'article',
    }));
    const fromVideos: RecommendedResource[] = videos.slice(0, 2).map((video) => ({
      id: video.id,
      title: video.title,
      reason: `New training · ${video.category}`,
      unitType: 'video',
    }));
    return [...fromArticles, ...fromVideos].slice(0, 5);
  }, [articles, videos]);

  if (resources.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="text-brand-500 size-4" aria-hidden />
          Recommended for you
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {resources.map((resource) => {
          const Icon = unitIcon[resource.unitType];
          return (
            <Link
              key={`${resource.unitType}-${resource.id}`}
              to={hrefFor(resource)}
              className="group hover:bg-surface-muted flex items-center gap-3 rounded-lg p-2.5 transition-colors"
            >
              <span className="bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300 flex size-9 shrink-0 items-center justify-center rounded-lg">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-foreground block truncate text-sm font-medium">
                  {resource.title}
                </span>
                <span className="text-foreground-subtle block truncate text-xs">
                  {resource.reason}
                </span>
              </span>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
