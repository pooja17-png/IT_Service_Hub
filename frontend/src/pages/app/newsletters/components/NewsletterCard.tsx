import { motion } from 'framer-motion';
import { ArrowUpRight, Clock, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

import { BookmarkButton, thumbnailTone } from '@/pages/app/_shared';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { staggerItem } from '@/lib/motion';
import type { Newsletter } from '@/types';

interface NewsletterCardProps {
  newsletter: Newsletter;
  bookmarked: boolean;
  onToggleBookmark: () => void;
}

/**
 * NewsletterCard — the archive card for a single issue (Blueprint §14.3, mirrors
 * the KB card pattern). A branded cover strip (gradient + grid overlay + issue
 * badge) tops a body of category, title, summary, and a publish/read-time meta
 * row. The whole card links to the reading page via a stretched title link;
 * the bookmark action stops propagation so it never navigates. Hover lifts the
 * surface (§18.2 micro-interactions).
 */
export function NewsletterCard({ newsletter, bookmarked, onToggleBookmark }: NewsletterCardProps) {
  const to = ROUTES.app.newsletter(newsletter.id);

  return (
    <motion.article
      variants={staggerItem}
      className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
    >
      {/* Cover strip */}
      <div
        className={cn(
          'relative flex h-24 items-end justify-between bg-gradient-to-br p-3',
          thumbnailTone(newsletter.coverTone),
        )}
      >
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
        <span className="relative flex size-9 items-center justify-center rounded-lg bg-white/15 text-white backdrop-blur-sm">
          <Mail className="size-4.5" aria-hidden />
        </span>
        <span className="relative rounded-full bg-black/25 px-2.5 py-1 text-2xs font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
          Issue #{newsletter.issueNumber}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <Badge variant="brand" className="w-fit">
          {newsletter.category}
        </Badge>

        <h3 className="mt-3 text-base font-semibold leading-snug tracking-tight text-foreground">
          <Link to={to} className="before:absolute before:inset-0 focus-visible:outline-none">
            {newsletter.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-foreground-muted">{newsletter.summary}</p>

        {/* Meta row */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-foreground-subtle">
          <span>{formatDate(newsletter.publishDate)}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" aria-hidden />
            {newsletter.readTimeMinutes} min read
          </span>
        </div>

        {/* Footer — sits above the stretched title link (relative z) */}
        <div className="relative z-10 mt-4 flex items-center gap-2 border-t border-border pt-3.5">
          <Button asChild variant="secondary" size="sm" className="flex-1">
            <Link to={to}>
              Read issue
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </Button>
          <BookmarkButton
            bookmarked={bookmarked}
            onToggle={onToggleBookmark}
            label={newsletter.title}
          />
        </div>
      </div>
    </motion.article>
  );
}
