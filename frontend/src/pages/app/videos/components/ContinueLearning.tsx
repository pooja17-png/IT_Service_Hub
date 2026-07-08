import { motion } from 'framer-motion';
import { GraduationCap, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { ProgressBar, SectionHeader, thumbnailTone } from '@/pages/app/_shared';
import { staggerContainer, staggerItem } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { ID, TrainingVideo } from '@/types';

interface ContinueLearningProps {
  videos: readonly TrainingVideo[];
  getProgress: (id: ID) => number;
}

/**
 * ContinueLearning — the "pick up where you left off" band (Blueprint §33.4
 * demo-friendly personalisation). Shows only videos that are in progress
 * (0 < percent < 100) as compact rows with a progress bar and a "Resume" link.
 * Renders nothing when the learner has nothing in flight, so the landing stays
 * clean for first-time users. UI-only — progress comes from useVideoProgress.
 */
export function ContinueLearning({ videos, getProgress }: ContinueLearningProps) {
  const inProgress = videos.filter((video) => {
    const p = getProgress(video.id);
    return p > 0 && p < 100;
  });

  if (inProgress.length === 0) return null;

  return (
    <section>
      <SectionHeader
        title="Continue learning"
        description="Pick up where you left off"
        icon={GraduationCap}
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {inProgress.map((video) => {
          const percent = getProgress(video.id);
          return (
            <motion.article
              key={video.id}
              variants={staggerItem}
              className="group flex items-center gap-4 rounded-xl border border-border bg-surface p-3 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
            >
              <Link
                to={ROUTES.app.video(video.id)}
                aria-label={`Resume ${video.title}`}
                className={cn(
                  'relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br',
                  thumbnailTone(video.thumbnailUrl),
                )}
              >
                <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
                <span className="relative flex size-8 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
                  <Play className="size-4 translate-x-px fill-current" aria-hidden />
                </span>
              </Link>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold leading-snug tracking-tight text-foreground">
                  {video.title}
                </h3>
                <div className="mt-2 flex items-center gap-2.5">
                  <ProgressBar percent={percent} label={video.title} className="flex-1" />
                  <span className="shrink-0 text-xs font-medium tabular-nums text-foreground-subtle">
                    {percent}%
                  </span>
                </div>
              </div>

              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link to={ROUTES.app.video(video.id)}>Resume</Link>
              </Button>
            </motion.article>
          );
        })}
      </motion.div>
    </section>
  );
}
