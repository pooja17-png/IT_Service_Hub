import { Bell, Clock, FileText, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AlertSeverityBadge } from '@/components/common';
import { ROUTES } from '@/constants/routes';
import { formatDuration } from '@/lib/format';
import type { ITAlert, KnowledgeArticle, TrainingVideo } from '@/types';

interface AiRelatedResourcesProps {
  articles: readonly KnowledgeArticle[];
  videos: readonly TrainingVideo[];
  alerts: readonly ITAlert[];
}

/**
 * AiRelatedResources — the "search integration" block on an answer (Blueprint
 * §16 unified search as AI recommendations; §15.1). Surfaces related KB
 * articles, training videos, and active alerts directly inside the response, so
 * the assistant reads as a doorway into the whole platform rather than an
 * isolated chatbot. Presentation-only; parents resolve the units.
 */
export function AiRelatedResources({ articles, videos, alerts }: AiRelatedResourcesProps) {
  const hasAny = articles.length > 0 || videos.length > 0 || alerts.length > 0;
  if (!hasAny) return null;

  return (
    <div className="mt-4 space-y-3">
      {articles.length > 0 && (
        <Group label="Related knowledge">
          {articles.map((article) => (
            <Link
              key={article.id}
              to={ROUTES.app.knowledgeArticle(article.id)}
              className="group flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2 transition-colors hover:border-brand-200 hover:bg-brand-50/60 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
            >
              <FileText className="size-4 shrink-0 text-brand-500" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                  {article.title}
                </span>
                <span className="text-2xs text-foreground-subtle">
                  {article.readingTimeMinutes} min read
                </span>
              </span>
            </Link>
          ))}
        </Group>
      )}

      {videos.length > 0 && (
        <Group label="Related videos">
          {videos.map((video) => (
            <Link
              key={video.id}
              to={ROUTES.app.videos}
              className="group flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2 transition-colors hover:border-brand-200 hover:bg-brand-50/60 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
            >
              <PlayCircle className="size-4 shrink-0 text-accent-600 dark:text-accent-300" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                  {video.title}
                </span>
                <span className="inline-flex items-center gap-1 text-2xs text-foreground-subtle">
                  <Clock className="size-2.5" aria-hidden />
                  {formatDuration(video.durationSeconds)}
                </span>
              </span>
            </Link>
          ))}
        </Group>
      )}

      {alerts.length > 0 && (
        <Group label="Related alerts">
          {alerts.map((alert) => (
            <Link
              key={alert.id}
              to={ROUTES.app.alerts}
              className="group flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2 transition-colors hover:border-brand-200 hover:bg-brand-50/60 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
            >
              <Bell className="size-4 shrink-0 text-warning-foreground" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                  {alert.title}
                </span>
              </span>
              <AlertSeverityBadge severity={alert.severity} />
            </Link>
          ))}
        </Group>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface-muted/50 p-3">
      <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-foreground-subtle">
        {label}
      </p>
      <div className="grid gap-1.5 sm:grid-cols-2">{children}</div>
    </div>
  );
}
