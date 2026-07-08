import { Clock, Eye, ThumbsUp } from 'lucide-react';

import { formatCompactNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { KnowledgeArticle } from '@/types';

interface ArticleMetaProps {
  article: KnowledgeArticle;
  className?: string;
}

/**
 * ArticleMeta — the reading-time / views / helpful engagement row shared by the
 * article card, preview drawer, and detail header. One component so the trust
 * signals (Blueprint §7.3) render identically everywhere.
 */
export function ArticleMeta({ article, className }: ArticleMetaProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-foreground-subtle',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        <Clock className="size-3.5" aria-hidden />
        {article.readingTimeMinutes} min read
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Eye className="size-3.5" aria-hidden />
        {formatCompactNumber(article.views)} views
      </span>
      <span className="inline-flex items-center gap-1.5">
        <ThumbsUp className="size-3.5" aria-hidden />
        {formatCompactNumber(article.helpfulCount)} helpful
      </span>
    </div>
  );
}
