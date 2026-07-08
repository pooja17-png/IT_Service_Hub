import { motion } from 'framer-motion';

import { fadeInUp } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  className?: string;
}

/**
 * SectionHeading — the shared eyebrow + title + description block used at the
 * top of each landing section, so section intros stay visually consistent
 * (Blueprint §18.2 "consistency; every component from the same kit").
 * Reveals on scroll via the shared fadeInUp variant.
 */
export function SectionHeading({ eyebrow, title, description, className }: SectionHeadingProps) {
  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.6 }}
      className={cn('mx-auto max-w-2xl text-center', className)}
    >
      <p className="inline-flex items-center rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700 dark:border-brand-900/60 dark:bg-brand-950/40 dark:text-brand-300">
        {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-pretty text-lg leading-relaxed text-foreground-muted">
          {description}
        </p>
      )}
    </motion.div>
  );
}
