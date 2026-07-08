import { CheckCircle2, Play } from 'lucide-react';

import { Badge } from '@/components/ui';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TrainingVideo } from '@/types';

interface VideoCardProps {
  video: TrainingVideo;
  /** Watch progress 0–100 (UI-only). */
  progress?: number;
}

/**
 * Thumbnail gradient keyed to the video's `thumbnailUrl` token. No real assets
 * ship in this sprint, so we render a premium branded gradient placeholder that
 * stays on-palette rather than a broken image.
 */
const thumbnailTone: Record<string, string> = {
  security: 'from-brand-700 via-brand-500 to-accent-500',
  network: 'from-accent-700 via-accent-500 to-brand-400',
  productivity: 'from-brand-800 via-brand-600 to-brand-400',
};

/**
 * VideoCard — a training video surfaced on the dashboard. Shows a branded
 * thumbnail with a play affordance, duration, category, and a UI-only progress
 * indicator (completed state when 100%). Rendered as an <article>.
 */
export function VideoCard({ video, progress = 0 }: VideoCardProps) {
  const tone =
    thumbnailTone[video.thumbnailUrl ?? ''] ?? 'from-brand-700 via-brand-500 to-accent-500';
  const completed = progress >= 100;

  return (
    <article className="group border-border bg-surface hover:border-brand-200 dark:hover:border-brand-800 flex h-full flex-col overflow-hidden rounded-xl border shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Thumbnail */}
      <div className={cn('relative aspect-video bg-gradient-to-br', tone)}>
        <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
        <div className="absolute inset-0 grid place-items-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
            <Play className="size-6 translate-x-0.5 fill-current" aria-hidden />
          </span>
        </div>
        <span className="text-2xs absolute right-2 bottom-2 rounded-md bg-black/55 px-1.5 py-0.5 font-medium text-white">
          {formatDuration(video.durationSeconds)}
        </span>
        {completed && (
          <span className="absolute top-2 left-2">
            <Badge variant="success">
              <CheckCircle2 className="size-3" aria-hidden />
              Completed
            </Badge>
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="bg-surface-muted h-1 w-full" aria-hidden>
        <div
          className={cn(
            'h-full transition-[width] duration-500',
            completed ? 'bg-success' : 'bg-brand-500',
          )}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>

      {/* Meta */}
      <div className="flex flex-1 flex-col p-4">
        <Badge variant="neutral" className="w-fit">
          {video.category}
        </Badge>
        <h3 className="text-foreground mt-2.5 text-sm leading-snug font-semibold tracking-tight">
          {video.title}
        </h3>
        <p
          className="text-foreground-subtle mt-auto pt-3 text-xs"
          aria-label={`${progress}% watched`}
        >
          {completed ? 'Watched' : progress > 0 ? `${progress}% watched` : 'Not started'}
        </p>
      </div>
    </article>
  );
}
