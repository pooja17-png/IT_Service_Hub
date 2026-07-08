import { motion } from 'framer-motion';
import type { ComponentType } from 'react';

import { SectionHeader } from '@/pages/app/_shared';
import { staggerContainer } from '@/lib/motion';
import type { ID, TrainingVideo } from '@/types';

import { VideoCard } from './VideoCard';

interface VideoRailProps {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  videos: readonly TrainingVideo[];
  /** Optional "view all" destination for the section header. */
  viewAllHref?: string;
  isBookmarked: (id: ID) => boolean;
  onToggleBookmark: (id: ID) => void;
  getProgress: (id: ID) => number;
}

/**
 * VideoRail — a titled band of training cards used across the discovery landing
 * ("Recently added", "Most watched", "Recommended for you"). Reuses the shared
 * SectionHeader rhythm and the staggerContainer/staggerItem motion so every rail
 * reveals card-by-card with the same calm cadence (Blueprint §18.2, §19.1). The
 * responsive grid keeps cards readable from mobile to desktop.
 */
export function VideoRail({
  title,
  description,
  icon,
  videos,
  viewAllHref,
  isBookmarked,
  onToggleBookmark,
  getProgress,
}: VideoRailProps) {
  if (videos.length === 0) return null;

  return (
    <section>
      <SectionHeader
        title={title}
        {...(description ? { description } : {})}
        {...(icon ? { icon } : {})}
        {...(viewAllHref ? { viewAllHref } : {})}
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {videos.map((video) => (
          <VideoCard
            key={video.id}
            video={video}
            bookmarked={isBookmarked(video.id)}
            onToggleBookmark={() => onToggleBookmark(video.id)}
            progress={getProgress(video.id)}
          />
        ))}
      </motion.div>
    </section>
  );
}
