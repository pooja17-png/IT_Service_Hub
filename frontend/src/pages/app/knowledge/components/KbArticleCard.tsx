import { motion } from 'framer-motion';
import { ArrowUpRight, Eye as PreviewIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Avatar, AvatarFallback, Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { getInitials } from '@/lib/format';
import { staggerItem } from '@/lib/motion';
import type { KnowledgeArticle } from '@/types';

import { updatedLabel } from '../kb-filters';
import { ArticleMeta } from './ArticleMeta';
import { BookmarkButton } from './BookmarkButton';

interface KbArticleCardProps {
  article: KnowledgeArticle;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  onPreview: (article: KnowledgeArticle) => void;
}

/**
 * KbArticleCard — the enterprise knowledge card (Blueprint §14.3). Surfaces the
 * category, title, summary, engagement meta, author, and freshness, plus the
 * three actions the brief calls for: bookmark, quick preview, and open. The
 * whole card links to the article; action buttons stop propagation so they
 * never trigger navigation. Hover lifts the surface (§18.2 micro-interactions).
 */
export function KbArticleCard({
  article,
  bookmarked,
  onToggleBookmark,
  onPreview,
}: KbArticleCardProps) {
  const to = ROUTES.app.knowledgeArticle(article.id);

  return (
    <motion.article
      variants={staggerItem}
      className="group relative flex h-full flex-col rounded-xl border border-border bg-surface p-5 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
    >
      {/* Header: category + bookmark */}
      <div className="mb-3 flex items-start justify-between gap-3">
        <Badge variant="brand">{article.category}</Badge>
        <BookmarkButton
          bookmarked={bookmarked}
          onToggle={onToggleBookmark}
          label={article.title}
        />
      </div>

      {/* Title links to the article (whole-card affordance via stretched link) */}
      <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground">
        <Link to={to} className="before:absolute before:inset-0 focus-visible:outline-none">
          {article.title}
        </Link>
      </h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-foreground-muted">{article.summary}</p>

      <ArticleMeta article={article} className="mt-4" />

      {/* Footer: author + freshness */}
      <div className="mt-4 flex items-center gap-2.5 border-t border-border pt-3.5">
        <Avatar className="size-6">
          <AvatarFallback className="text-[0.625rem]">{getInitials(article.author)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 text-xs">
          <p className="truncate font-medium text-foreground">{article.author}</p>
          <p className="truncate text-foreground-subtle">{updatedLabel(article)}</p>
        </div>
      </div>

      {/* Actions — sit above the stretched title link (relative z) */}
      <div className="relative z-10 mt-4 flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="flex-1"
          onClick={() => onPreview(article)}
          leftIcon={<PreviewIcon />}
        >
          Preview
        </Button>
        <Button asChild variant="secondary" size="sm" className="flex-1">
          <Link to={to}>
            Open
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </motion.article>
  );
}
