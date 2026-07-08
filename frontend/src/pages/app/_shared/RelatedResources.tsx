import { Bell, FileText, Mail, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AlertSeverityBadge } from '@/components/common';
import { ROUTES } from '@/constants/routes';
import { formatDuration } from '@/lib/format';
import type { ITAlert, KnowledgeArticle, Newsletter, TrainingVideo } from '@/types';

interface RelatedResourcesProps {
  /** Section heading; defaults to the ecosystem-wide "Related resources". */
  title?: string;
  articles?: readonly KnowledgeArticle[];
  videos?: readonly TrainingVideo[];
  newsletters?: readonly Newsletter[];
  alerts?: readonly ITAlert[];
}

/**
 * RelatedResources — the cross-module discovery rail that ties the platform into
 * one intelligent ecosystem (brief "Additional Enhancement"): a video points to
 * KB articles, a newsletter to training videos, an alert to troubleshooting
 * articles. Generalises the KB `RelatedContent` to every knowledge-unit type and
 * links each into its real destination. Presentation-only: callers pass resolved
 * units (curated now, AI-retrieved later, §15.1).
 */
export function RelatedResources({
  title = 'Related resources',
  articles = [],
  videos = [],
  newsletters = [],
  alerts = [],
}: RelatedResourcesProps) {
  const hasAny =
    articles.length > 0 || videos.length > 0 || newsletters.length > 0 || alerts.length > 0;
  if (!hasAny) return null;

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>

      {articles.length > 0 && (
        <Group heading="Knowledge articles">
          {articles.map((article) => (
            <li key={article.id}>
              <ResourceLink
                to={ROUTES.app.knowledgeArticle(article.id)}
                icon={<FileText className="size-4" aria-hidden />}
                tone="brand"
                title={article.title}
                meta={`${article.readingTimeMinutes} min read`}
              />
            </li>
          ))}
        </Group>
      )}

      {videos.length > 0 && (
        <Group heading="Training videos">
          {videos.map((video) => (
            <li key={video.id}>
              <ResourceLink
                to={ROUTES.app.video(video.id)}
                icon={<PlayCircle className="size-4" aria-hidden />}
                tone="accent"
                title={video.title}
                meta={`${formatDuration(video.durationSeconds)} watch`}
              />
            </li>
          ))}
        </Group>
      )}

      {newsletters.length > 0 && (
        <Group heading="Newsletters">
          {newsletters.map((newsletter) => (
            <li key={newsletter.id}>
              <ResourceLink
                to={ROUTES.app.newsletter(newsletter.id)}
                icon={<Mail className="size-4" aria-hidden />}
                tone="brand"
                title={newsletter.title}
                meta={`${newsletter.readTimeMinutes} min read`}
              />
            </li>
          ))}
        </Group>
      )}

      {alerts.length > 0 && (
        <Group heading="Related alerts">
          {alerts.map((alert) => (
            <li key={alert.id}>
              <Link
                to={ROUTES.app.alerts}
                className="group flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/50 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
              >
                <div className="flex items-center gap-2">
                  <Bell className="size-3.5 text-foreground-subtle" aria-hidden />
                  <AlertSeverityBadge severity={alert.severity} />
                </div>
                <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                  {alert.title}
                </p>
              </Link>
            </li>
          ))}
        </Group>
      )}
    </div>
  );
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
        {heading}
      </h3>
      <ul className="flex flex-col gap-2">{children}</ul>
    </div>
  );
}

function ResourceLink({
  to,
  icon,
  tone,
  title,
  meta,
}: {
  to: string;
  icon: React.ReactNode;
  tone: 'brand' | 'accent';
  title: string;
  meta: string;
}) {
  const toneClass =
    tone === 'brand'
      ? 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300'
      : 'bg-accent-100 text-accent-700 dark:bg-accent-900/40 dark:text-accent-200';
  return (
    <Link
      to={to}
      className="group flex gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/50 dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
    >
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${toneClass}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
          {title}
        </p>
        <p className="mt-0.5 text-xs text-foreground-subtle">{meta}</p>
      </div>
    </Link>
  );
}
