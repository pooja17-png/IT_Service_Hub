import { ArrowUpRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { useArticle } from '@/api';
import { Spinner } from '@/components/feedback';
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { getInitials } from '@/lib/format';
import { bodyToBlocks } from '@/pages/app/_shared';
import type { KnowledgeArticle } from '@/types';

import { updatedLabel } from '../kb-filters';
import { ArticleBody } from './ArticleBody';
import { ArticleMeta } from './ArticleMeta';
import { BookmarkButton } from './BookmarkButton';

interface QuickPreviewDrawerProps {
  article: KnowledgeArticle | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (id: string) => void;
}

/**
 * QuickPreviewDrawer — a right-side peek at an article without leaving the list
 * (Blueprint §16.2 "preview before commit"). Shows the header, engagement meta,
 * and a scrollable preview of the body, with bookmark + "Open full article"
 * actions. Reuses ArticleBody so the preview and the detail page render content
 * identically. Backed by the accessible Drawer primitive (focus trap, escape).
 */
export function QuickPreviewDrawer({
  article,
  open,
  onOpenChange,
  isBookmarked,
  onToggleBookmark,
}: QuickPreviewDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        {article && (
          <QuickPreviewBody
            article={article}
            open={open}
            isBookmarked={isBookmarked}
            onToggleBookmark={onToggleBookmark}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}

interface QuickPreviewBodyProps {
  article: KnowledgeArticle;
  open: boolean;
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (id: string) => void;
}

/**
 * QuickPreviewBody — the drawer's content, split out so the article body can be
 * fetched with a hook (only enabled while the drawer is open). Renders the live
 * body as paragraph blocks via `ArticleBody`, falling back to a spinner while it
 * loads and to the summary if the body is unavailable.
 */
function QuickPreviewBody({
  article,
  open,
  isBookmarked,
  onToggleBookmark,
}: QuickPreviewBodyProps) {
  const { data, isLoading } = useArticle(open ? article.id : undefined);
  const blocks = useMemo(() => (data ? bodyToBlocks(data.body) : []), [data]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-border p-6 pr-14">
        <Badge variant="brand" className="mb-3">
          {article.category}
        </Badge>
        <DrawerTitle className="text-xl leading-snug">{article.title}</DrawerTitle>
        <p className="mt-2 text-sm text-foreground-muted">{article.summary}</p>

        <div className="mt-4 flex items-center gap-2.5">
          <Avatar className="size-7">
            <AvatarFallback className="text-[0.6875rem]">
              {getInitials(article.author)}
            </AvatarFallback>
          </Avatar>
          <div className="text-xs">
            <p className="font-medium text-foreground">{article.author}</p>
            <p className="text-foreground-subtle">{updatedLabel(article)}</p>
          </div>
        </div>
        <ArticleMeta article={article} className="mt-4" />
      </div>

      {/* Scrollable preview body */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : blocks.length > 0 ? (
          <ArticleBody blocks={blocks} />
        ) : (
          <p className="text-[0.9375rem] leading-relaxed text-foreground-muted">
            {article.summary}
          </p>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex items-center gap-3 border-t border-border p-4">
        <BookmarkButton
          variant="labelled"
          bookmarked={isBookmarked(article.id)}
          onToggle={() => onToggleBookmark(article.id)}
          label={article.title}
        />
        <DrawerClose asChild>
          <Button asChild className="flex-1">
            <Link to={ROUTES.app.knowledgeArticle(article.id)}>
              Open full article
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </DrawerClose>
      </div>
    </div>
  );
}
