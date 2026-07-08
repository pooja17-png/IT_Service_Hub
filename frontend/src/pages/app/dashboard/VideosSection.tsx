import { motion } from 'framer-motion';
import { Video } from 'lucide-react';

import { ROUTES } from '@/constants/routes';
import { staggerContainer, staggerItem } from '@/lib/motion';
import type { TrainingVideo, VideoProgress } from '@/types';

import { SectionHeader } from './SectionHeader';
import { VideoCard } from './VideoCard';

interface VideosSectionProps {
  videos: readonly TrainingVideo[];
  progress: readonly VideoProgress[];
}

/** Featured training videos — a staggered grid of VideoCards with progress. */
export function VideosSection({ videos, progress }: VideosSectionProps) {
  const percentFor = (videoId: string) =>
    progress.find((entry) => entry.videoId === videoId)?.percent ?? 0;

  return (
    <section>
      <SectionHeader
        title="Featured training videos"
        description="Short, guided walkthroughs"
        icon={Video}
        viewAllHref={ROUTES.app.videos}
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {videos.map((video) => (
          <motion.div key={video.id} variants={staggerItem}>
            <VideoCard video={video} progress={percentFor(video.id)} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
