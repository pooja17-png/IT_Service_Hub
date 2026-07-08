import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Eye, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { BookmarkButton, DifficultyBadge, ProgressBar, thumbnailTone } from '@/pages/app/_shared';
import { formatCompactNumber, formatDuration } from '@/lib/format';
import { staggerItem } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { estimatedLearningMinutes, type TrainingVideo } from '@/types';

interface VideoCardProps {
  video: TrainingVideo;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  /** Watch progress 0–100 (UI-only). */
  progress: number;
}

/**
 * VideoCard — the learning-portal training card (Blueprint §14.3, §18.2). A
 * branded gradient thumbnail carries the difficulty (top-left), a bookmark
 * (top-right), a centered play affordance, and the duration chip (bottom-right),
 * matching the dashboard VideoCard treatment. A thin progress bar sits under the
 * thumbnail; the body surfaces category, title (whole-card stretched link),
 * summary, and learning meta. Hover lifts the surface. Action buttons stop
 * propagation so they never trigger the card-wide navigation.
 */
export function VideoCard({ video, bookmarked, onToggleBookmark, progress }: VideoCardProps) {
  const to = ROUTES.app.video(video.id);
  const completed = progress >= 100;
  const learningMinutes = estimatedLearningMinutes(video);

  return (
    <motion.article
      variants={staggerItem}
      className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
    >
      {/* Thumbnail */}
      <div className={cn('relative aspect-video bg-gradient-to-br', thumbnailTone(video.thumbnailUrl))}>
        <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />

        {/* Difficulty (top-left) */}
        <span className="absolute left-2 top-2">
          <DifficultyBadge difficulty={video.difficulty} />
        </span>

        {/* Bookmark (top-right) — above the stretched link */}
        <div className="absolute right-2 top-2 z-10">
          <BookmarkButton
            bookmarked={bookmarked}
            onToggle={onToggleBookmark}
            label={video.title}
            className="bg-black/25 text-white hover:bg-black/40 hover:text-white dark:hover:bg-black/40"
          />
        </div>

        {/* Play affordance */}
        <div className="absolute inset-0 grid place-items-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
            <Play className="size-6 translate-x-0.5 fill-current" aria-hidden />
          </span>
        </div>

        {/* Duration chip (bottom-right) */}
        <span className="text-2xs absolute bottom-2 right-2 rounded-md bg-black/55 px-1.5 py-0.5 font-medium text-white">
          {formatDuration(video.durationSeconds)}
        </span>

        {completed && (
          <span className="absolute bottom-2 left-2">
            <Badge variant="success">
              <CheckCircle2 className="size-3" aria-hidden />
              Completed
            </Badge>
          </span>
        )}
      </div>

      {/* Progress */}
      <ProgressBar
        percent={progress}
        label={video.title}
        className="h-1 rounded-none"
      />

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <Badge variant="neutral" className="w-fit">
          {video.category}
        </Badge>

        <h3 className="mt-2.5 text-base font-semibold leading-snug tracking-tight text-foreground">
          <Link to={to} className="before:absolute before:inset-0 focus-visible:outline-none">
            {video.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-foreground-muted">{video.summary}</p>

        {/* Meta */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-foreground-subtle">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden />
            {learningMinutes} min learning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Eye className="size-3.5" aria-hidden />
            {formatCompactNumber(video.views)} views
          </span>
        </div>

        {/* Footer action — sits above the stretched title link (relative z) */}
        <div className="relative z-10 mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
          <span className="text-xs font-medium text-foreground-subtle" aria-hidden>
            {completed ? 'Watched' : progress > 0 ? `${progress}% watched` : 'Not started'}
          </span>
          <Button asChild variant="secondary" size="sm">
            <Link to={to}>
              <Play className="size-4 fill-current" aria-hidden />
              {progress > 0 && !completed ? 'Resume' : 'Play'}
            </Link>
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
