import { Clock, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Avatar, AvatarFallback, Badge, Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { BookmarkButton, DifficultyBadge, thumbnailTone } from '@/pages/app/_shared';
import { formatDuration, getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import { estimatedLearningMinutes, type TrainingVideo } from '@/types';

interface FeaturedVideoProps {
  video: TrainingVideo;
  bookmarked: boolean;
  onToggleBookmark: () => void;
}

/**
 * FeaturedVideo — the premium spotlight card that headlines the Videos discovery
 * landing (Blueprint §18.3 hero-forward). A large branded gradient thumbnail sits
 * beside the pitch on desktop (stacked on mobile), with a bold "Watch now" call
 * to action linking straight into the detail page. Deliberately larger and more
 * expressive than a grid VideoCard so one standout video anchors the page.
 */
export function FeaturedVideo({ video, bookmarked, onToggleBookmark }: FeaturedVideoProps) {
  const to = ROUTES.app.video(video.id);
  const learningMinutes = estimatedLearningMinutes(video);

  return (
    <section className="bg-brand-mesh relative overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="grid gap-0 lg:grid-cols-2">
        {/* Thumbnail */}
        <Link
          to={to}
          aria-label={`Watch ${video.title}`}
          className={cn(
            'group relative block aspect-video bg-gradient-to-br lg:aspect-auto lg:min-h-[22rem]',
            thumbnailTone(video.thumbnailUrl),
          )}
        >
          <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
          <div className="absolute inset-0 grid place-items-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
              <Play className="size-8 translate-x-0.5 fill-current" aria-hidden />
            </span>
          </div>
          <span className="text-2xs absolute bottom-3 right-3 rounded-md bg-black/55 px-2 py-0.5 font-medium text-white">
            {formatDuration(video.durationSeconds)}
          </span>
        </Link>

        {/* Pitch */}
        <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Featured</Badge>
            <Badge variant="neutral">{video.category}</Badge>
            <DifficultyBadge difficulty={video.difficulty} />
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {video.title}
          </h2>
          <p className="max-w-xl text-sm text-foreground-muted sm:text-base">{video.summary}</p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-foreground-subtle">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden />
              {learningMinutes} min learning
            </span>
            <span className="inline-flex items-center gap-2">
              <Avatar className="size-6">
                <AvatarFallback className="text-[0.625rem]">
                  {getInitials(video.instructor)}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium text-foreground-muted">{video.instructor}</span>
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link to={to}>
                <Play className="size-5 fill-current" aria-hidden />
                Watch now
              </Link>
            </Button>
            <BookmarkButton
              variant="labelled"
              bookmarked={bookmarked}
              onToggle={onToggleBookmark}
              label={video.title}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
