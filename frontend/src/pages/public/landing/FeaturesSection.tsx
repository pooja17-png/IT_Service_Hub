import { motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  PlayCircle,
  Search,
  Sparkles,
  type LucideIcon,
  Newspaper,
} from 'lucide-react';

import { fadeInUp, staggerContainer } from '@/lib/motion';

import { SectionHeading } from './SectionHeading';

/**
 * FeaturesSection — the six flagship capabilities (Blueprint §14). Each card
 * has an icon, a short description, and a premium hover-lift. Reuses the
 * shared motion variants; the grid staggers in as it scrolls into view.
 */
interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon: Sparkles,
    title: 'AI Knowledge Assistant',
    description:
      'Ask in plain language and get grounded, cited answers drawn only from your organization’s approved knowledge — never a guess.',
  },
  {
    icon: BookOpen,
    title: 'Knowledge Base',
    description:
      'Browse categorized, versioned articles with clear ownership and freshness dates, so you always trust what you read.',
  },
  {
    icon: PlayCircle,
    title: 'Training Videos',
    description:
      'Learn visually with a searchable video library — jump straight to the exact moment inside a time-coded transcript.',
  },
  {
    icon: Newspaper,
    title: 'IT News & Updates',
    description:
      'Stay current with an archive of IT newsletters and announcements, searchable alongside everything else.',
  },
  {
    icon: Search,
    title: 'Smart Search',
    description:
      'One search across articles, videos, alerts, and newsletters — typo-tolerant and ranked by relevance and freshness.',
  },
  {
    icon: Bell,
    title: 'IT Alerts',
    description:
      'See severity-ranked operational notices at a glance, and the assistant stays aware of active incidents.',
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="bg-section-tint scroll-mt-20 px-6 py-24 sm:py-28 lg:px-8">
      <SectionHeading
        eyebrow="Capabilities"
        title="Everything employees need, in one place"
        description="A single, intelligent surface that turns scattered IT knowledge into fast, self-service answers."
      />

      <motion.ul
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <motion.li key={title} variants={fadeInUp}>
            <article className="group relative h-full overflow-hidden rounded-2xl border border-border bg-surface p-7 shadow-sm transition-[transform,box-shadow,border-color] duration-300 ease-[var(--ease-standard)] hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-lg dark:hover:border-brand-800">
              {/* Faint brand wash that surfaces on hover — dashboard-like depth. */}
              <span
                className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-brand-300/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                aria-hidden
              />
              <span className="flex size-12 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600 shadow-xs transition-[background-color,border-color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:border-brand-200 group-hover:bg-brand-100 dark:border-brand-900/60 dark:bg-brand-950/50 dark:text-brand-300 dark:group-hover:border-brand-800 dark:group-hover:bg-brand-900/60">
                <Icon className="size-[1.35rem]" strokeWidth={1.75} aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground-muted">{description}</p>
            </article>
          </motion.li>
        ))}
      </motion.ul>
    </section>
  );
}
