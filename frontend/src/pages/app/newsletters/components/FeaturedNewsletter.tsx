import { motion } from 'framer-motion';
import { ArrowRight, Check, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

import { BookmarkButton, thumbnailTone } from '@/pages/app/_shared';
import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { fadeInUp } from '@/lib/motion';
import type { Newsletter } from '@/types';

interface FeaturedNewsletterProps {
  newsletter: Newsletter;
  bookmarked: boolean;
  onToggleBookmark: () => void;
}

/**
 * FeaturedNewsletter — the oversized hero card for the latest issue (Blueprint
 * §18.3 editorial spotlight). Larger and distinct from the archive cards: a big
 * branded cover gradient sits side-by-side (on lg) with the issue's category,
 * title, summary, "Featured Highlights" list, and a primary "Read issue" action.
 * Uses the brand-mesh accent so it clearly reads as the marquee unit.
 */
export function FeaturedNewsletter({
  newsletter,
  bookmarked,
  onToggleBookmark,
}: FeaturedNewsletterProps) {
  const to = ROUTES.app.newsletter(newsletter.id);

  return (
    <motion.article
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="bg-brand-mesh relative overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr]">
        {/* Cover */}
        <div
          className={cn(
            'relative min-h-[12rem] bg-gradient-to-br p-6 lg:min-h-full',
            thumbnailTone(newsletter.coverTone),
          )}
        >
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
          <div className="relative flex h-full flex-col justify-between gap-6">
            <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-2xs font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
              Latest issue · #{newsletter.issueNumber}
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-white/90">
              <span>{formatDate(newsletter.publishDate)}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden />
                {newsletter.readTimeMinutes} min read
              </span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-4 p-6 sm:p-8">
          <Badge variant="brand" className="w-fit">
            {newsletter.category}
          </Badge>

          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              <Link to={to} className="transition-colors hover:text-brand-700 dark:hover:text-brand-200">
                {newsletter.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-foreground-muted sm:text-base">{newsletter.summary}</p>
          </div>

          {newsletter.highlights.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
                Featured highlights
              </p>
              <ul className="flex flex-col gap-2">
                {newsletter.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2.5 text-sm text-foreground-muted">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-200">
                      <Check className="size-3" aria-hidden />
                    </span>
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <Button asChild>
              <Link to={to}>
                Read issue
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
            <BookmarkButton
              variant="labelled"
              bookmarked={bookmarked}
              onToggle={onToggleBookmark}
              label={newsletter.title}
            />
          </div>
        </div>
      </div>
    </motion.article>
  );
}
