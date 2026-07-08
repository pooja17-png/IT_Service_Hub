import { motion } from 'framer-motion';
import { Clock, Gauge, GraduationCap, LayoutGrid, Radio, type LucideIcon } from 'lucide-react';

import { fadeInUp, staggerContainer } from '@/lib/motion';

import { SectionHeading } from './SectionHeading';

/**
 * BenefitsSection — "Why use this platform" (Blueprint §7.4 emotional arc,
 * §3 vision pillars). Employee-centric benefits, framed as outcomes rather
 * than features. Sits on a muted surface band to give the page rhythm.
 */
interface Benefit {
  icon: LucideIcon;
  title: string;
  description: string;
}

const BENEFITS: Benefit[] = [
  {
    icon: Clock,
    title: 'Find answers faster',
    description: 'Skip the ticket queue — get a trustworthy answer in seconds, any time of day.',
  },
  {
    icon: Gauge,
    title: 'Reduce downtime',
    description: 'Resolve blockers yourself and get back to work instead of waiting on support.',
  },
  {
    icon: GraduationCap,
    title: 'Learn through videos',
    description: 'Follow step-by-step training and jump to the exact moment you need.',
  },
  {
    icon: Radio,
    title: 'Stay informed',
    description: 'Know about outages, changes, and IT news the moment they matter.',
  },
  {
    icon: LayoutGrid,
    title: 'Everything in one place',
    description: 'One home for knowledge, videos, alerts, and search — no more hunting across tools.',
  },
];

export function BenefitsSection() {
  return (
    <section id="benefits" className="scroll-mt-20 bg-surface-muted px-6 py-24 sm:py-28 lg:px-8">
      <SectionHeading
        eyebrow="Why teams adopt it"
        title="Built for employees, not IT paperwork"
        description="Every feature exists to get people back to productive work sooner."
      />

      <motion.ul
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="mx-auto mt-16 grid max-w-5xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {BENEFITS.map(({ icon: Icon, title, description }) => (
          <motion.li
            key={title}
            variants={fadeInUp}
            className="group flex gap-4 rounded-2xl border border-border bg-surface p-6 shadow-sm transition-[transform,box-shadow,border-color] duration-300 ease-[var(--ease-standard)] hover:-translate-y-1 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
          >
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600 shadow-xs transition-transform duration-300 group-hover:-translate-y-0.5 dark:border-brand-900/60 dark:bg-brand-950/50 dark:text-brand-300"
              aria-hidden
            >
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
            <div>
              <h3 className="text-base font-semibold tracking-tight text-foreground">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground-muted">{description}</p>
            </div>
          </motion.li>
        ))}
      </motion.ul>
    </section>
  );
}
