import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Clock,
  FileText,
  History,
  MessagesSquare,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { AlertSeverityBadge } from '@/components/common';
import { ROUTES } from '@/constants/routes';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { formatDuration } from '@/lib/format';
import {
  assistantSimilarQuestions,
  mockAlerts,
  mockArticles,
  mockVideos,
} from '@/mocks';
import type { AssistantRelated } from '@/mocks';
import type { KnowledgeArticle } from '@/types';

import { resolveRelated } from '../resolve-related';

interface ContextPanelProps {
  /** The related-content payload of the most recent answer, if any. */
  activeRelated: AssistantRelated | null;
  /** Ask a "similar question" from the panel. */
  onAsk: (question: string) => void;
}

/**
 * ContextPanel — the right-side contextual workspace rail that turns the
 * assistant from a chatbot into an integrated workspace (Blueprint §15/§16;
 * enhancement brief). It dynamically reflects the *current* conversation:
 * related knowledge, training videos, and active alerts follow the latest
 * answer, while similar questions and recently-viewed resources keep the whole
 * platform one glance away. When idle it shows sensible defaults so the panel is
 * never empty. All data is mock; the component is presentation-only.
 */
export function ContextPanel({ activeRelated, onAsk }: ContextPanelProps) {
  const { recentIds } = useRecentlyViewed();

  // When a conversation is active, mirror its related content; otherwise fall
  // back to a curated default so the workspace always feels populated.
  const resolved = useMemo(() => {
    if (activeRelated) return resolveRelated(activeRelated);
    return {
      articles: mockArticles.filter((a) => a.governance.status === 'published').slice(0, 3),
      videos: mockVideos.slice(0, 2),
      alerts: mockAlerts.slice(0, 2),
    };
  }, [activeRelated]);

  const recentlyViewed = useMemo<KnowledgeArticle[]>(
    () =>
      recentIds
        .map((id) => mockArticles.find((a) => a.id === id && a.governance.status === 'published'))
        .filter((a): a is KnowledgeArticle => Boolean(a))
        .slice(0, 3),
    [recentIds],
  );

  // A stable key so the panel content cross-fades when the active answer changes.
  const contextKey = activeRelated
    ? `${activeRelated.articleIds.join()}-${activeRelated.videoIds.join()}`
    : 'default';

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-foreground">Workspace</h2>
          <p className="text-2xs text-foreground-subtle">
            {activeRelated ? 'Relevant to this conversation' : 'Explore while you ask'}
          </p>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={contextKey}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          className="flex flex-col gap-5"
        >
          {/* Related knowledge */}
          {resolved.articles.length > 0 && (
            <PanelSection icon={FileText} title="Related knowledge">
              <ul className="flex flex-col gap-1.5">
                {resolved.articles.map((article) => (
                  <li key={article.id}>
                    <Link
                      to={ROUTES.app.knowledgeArticle(article.id)}
                      className="group flex items-start gap-2.5 rounded-lg p-2 transition-colors hover:bg-brand-50/60 dark:hover:bg-brand-950/30"
                    >
                      <FileText
                        className="mt-0.5 size-4 shrink-0 text-brand-500"
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-xs font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                          {article.title}
                        </span>
                        <span className="text-2xs text-foreground-subtle">
                          {article.readingTimeMinutes} min read
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </PanelSection>
          )}

          {/* Relevant training videos */}
          {resolved.videos.length > 0 && (
            <PanelSection icon={PlayCircle} title="Training videos">
              <ul className="flex flex-col gap-1.5">
                {resolved.videos.map((video) => (
                  <li key={video.id}>
                    <Link
                      to={ROUTES.app.videos}
                      className="group flex items-start gap-2.5 rounded-lg p-2 transition-colors hover:bg-brand-50/60 dark:hover:bg-brand-950/30"
                    >
                      <PlayCircle
                        className="mt-0.5 size-4 shrink-0 text-accent-600 dark:text-accent-300"
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-xs font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                          {video.title}
                        </span>
                        <span className="inline-flex items-center gap-1 text-2xs text-foreground-subtle">
                          <Clock className="size-2.5" aria-hidden />
                          {formatDuration(video.durationSeconds)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </PanelSection>
          )}

          {/* Active IT alerts */}
          {resolved.alerts.length > 0 && (
            <PanelSection icon={Bell} title="Active IT alerts">
              <ul className="flex flex-col gap-2">
                {resolved.alerts.map((alert) => (
                  <li key={alert.id}>
                    <Link
                      to={ROUTES.app.alerts}
                      className="group flex flex-col gap-1.5 rounded-lg border border-border bg-surface p-2.5 transition-colors hover:border-brand-200 dark:hover:border-brand-800"
                    >
                      <AlertSeverityBadge severity={alert.severity} />
                      <span className="line-clamp-2 text-xs font-medium leading-snug text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                        {alert.title}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </PanelSection>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Similar questions — stable across turns (demand signals) */}
      <PanelSection icon={MessagesSquare} title="Similar questions">
        <div className="flex flex-col gap-1">
          {assistantSimilarQuestions.slice(0, 4).map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => onAsk(question)}
              className="group flex items-center gap-2 rounded-lg p-2 text-left transition-colors hover:bg-brand-50/60 dark:hover:bg-brand-950/30"
            >
              <MessagesSquare
                className="size-3.5 shrink-0 text-foreground-subtle"
                aria-hidden
              />
              <span className="min-w-0 flex-1 text-xs text-foreground-muted group-hover:text-brand-700 dark:group-hover:text-brand-200">
                {question}
              </span>
            </button>
          ))}
        </div>
      </PanelSection>

      {/* Recently viewed — only when the user has a history */}
      {recentlyViewed.length > 0 && (
        <PanelSection icon={History} title="Recently viewed">
          <ul className="flex flex-col gap-1.5">
            {recentlyViewed.map((article) => (
              <li key={article.id}>
                <Link
                  to={ROUTES.app.knowledgeArticle(article.id)}
                  className="group flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-brand-50/60 dark:hover:bg-brand-950/30"
                >
                  <Clock className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden />
                  <span className="line-clamp-1 text-xs font-medium text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                    {article.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </PanelSection>
      )}
    </div>
  );
}

interface PanelSectionProps {
  icon: typeof FileText;
  title: string;
  children: React.ReactNode;
}

function PanelSection({ icon: Icon, title, children }: PanelSectionProps) {
  return (
    <section className="rounded-xl border border-border bg-surface p-3.5 shadow-sm">
      <h3 className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Icon className="size-3.5 text-brand-500" aria-hidden />
        {title}
      </h3>
      {children}
    </section>
  );
}
