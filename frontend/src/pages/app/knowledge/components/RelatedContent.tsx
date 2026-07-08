import { FileText, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AlertSeverityBadge } from '@/components/common';
import { ROUTES } from '@/constants/routes';
import { formatDuration } from '@/lib/format';
import type { ITAlert, KnowledgeArticle, TrainingVideo } from '@/types';

interface RelatedContentProps {
  articles: readonly KnowledgeArticle[];
  videos: readonly TrainingVideo[];
  alerts: readonly ITAlert[];
}

/**
 * RelatedContent — the "Related Articles / Videos / Alerts" rail on the article
 * page (Blueprint §14.3 related content; §15.1 recommendations). Today these
 * are curated mock relations; later they arrive from the AI retrieval layer, so
 * the component takes resolved units and stays presentation-only.
 */
export function RelatedContent({ articles, videos, alerts }: RelatedContentProps) {
  const hasAny = articles.length > 0 || videos.length > 0 || alerts.length > 0;
  if (!hasAny) return null;

  return (
    <div className="flex flex-col gap-6">
      {articles.length > 0 && (
        <RelatedGroup title="Related articles">
          {articles.map((article) => (
            <li key={article.id}>
              <Link
                to={ROUTES.app.knowledgeArticle(article.id)}
                className="group flex gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/50 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
                  <FileText className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                    {article.title}
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-subtle">
                    {article.readingTimeMinutes} min read
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </RelatedGroup>
      )}

      {videos.length > 0 && (
        <RelatedGroup title="Related videos">
          {videos.map((video) => (
            <li key={video.id}>
              <Link
                to={ROUTES.app.videos}
                className="group flex gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/50 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-100 text-accent-700 dark:bg-accent-900/40 dark:text-accent-200">
                  <PlayCircle className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                    {video.title}
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-subtle">
                    {formatDuration(video.durationSeconds)} watch
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </RelatedGroup>
      )}

      {alerts.length > 0 && (
        <RelatedGroup title="Related alerts">
          {alerts.map((alert) => (
            <li key={alert.id}>
              <Link
                to={ROUTES.app.alerts}
                className="group flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/50 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
              >
                <AlertSeverityBadge severity={alert.severity} />
                <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                  {alert.title}
                </p>
              </Link>
            </li>
          ))}
        </RelatedGroup>
      )}
    </div>
  );
}

function RelatedGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-foreground">{title}</h3>
      <ul className="flex flex-col gap-2">{children}</ul>
    </div>
  );
}
