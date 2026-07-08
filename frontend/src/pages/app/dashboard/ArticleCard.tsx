import { ArrowUpRight, Clock, FileText } from 'lucide-react';

import { Badge } from '@/components/ui';
import { formatDate } from '@/lib/format';
import type { KnowledgeArticle } from '@/types';

interface ArticleCardProps {
  article: KnowledgeArticle;
}

/**
 * ArticleCard — a knowledge article surfaced on the dashboard. Shows title,
 * category, last-updated freshness cue, and estimated reading time. Rendered
 * as an <article> for semantics; hover lifts and reveals the open affordance.
 */
export function ArticleCard({ article }: ArticleCardProps) {
  return (
    <article className="group border-border bg-surface hover:border-brand-200 dark:hover:border-brand-800 flex h-full flex-col rounded-xl border p-5 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="mb-3 flex items-center justify-between gap-3">
        <Badge variant="brand">{article.category}</Badge>
        <span className="bg-surface-muted text-foreground-subtle group-hover:bg-brand-50 group-hover:text-brand-600 dark:group-hover:bg-brand-950/50 dark:group-hover:text-brand-300 flex size-8 items-center justify-center rounded-lg transition-colors">
          <FileText className="size-4" aria-hidden />
        </span>
      </div>

      <h3 className="text-foreground text-base leading-snug font-semibold tracking-tight">
        {article.title}
      </h3>
      <p className="text-foreground-muted mt-1.5 line-clamp-2 text-sm">{article.summary}</p>

      <div className="border-border text-foreground-subtle mt-4 flex items-center justify-between gap-3 border-t pt-3 text-xs">
        <span>Updated {formatDate(article.governance.updatedAt)}</span>
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" aria-hidden />
          {article.readingTimeMinutes} min read
        </span>
      </div>

      {/* Reveal-on-hover open cue (decorative — whole card is the target). */}
      <span
        className="text-brand-600 dark:text-brand-300 mt-3 inline-flex items-center gap-1 text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100"
        aria-hidden
      >
        Read article
        <ArrowUpRight className="size-3.5" />
      </span>
    </article>
  );
}
