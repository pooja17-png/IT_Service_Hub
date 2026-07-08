import { motion } from 'framer-motion';
import {
  BookOpen,
  LayoutDashboard,
  LogIn,
  MonitorPlay,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

import { fadeInUp, staggerContainer } from '@/lib/motion';

import { SectionHeading } from './SectionHeading';

/**
 * OverviewSection — the product journey (Blueprint §7.1 confidence-building
 * flow): Landing → Login → Dashboard → AI Assistant → Knowledge & Resources.
 * Rendered as a connected step rail: a horizontal timeline on desktop, a
 * vertical one on mobile, so the flow reads clearly at every breakpoint.
 */
interface Step {
  icon: LucideIcon;
  title: string;
  description: string;
}

const STEPS: Step[] = [
  { icon: Sparkles, title: 'Landing', description: 'Discover what the Hub offers.' },
  { icon: LogIn, title: 'Login', description: 'Sign in securely with enterprise SSO.' },
  { icon: LayoutDashboard, title: 'Dashboard', description: 'Your personalized IT home.' },
  { icon: MonitorPlay, title: 'AI Assistant', description: 'Ask and get a grounded answer.' },
  { icon: BookOpen, title: 'Knowledge & Resources', description: 'Dive into the full source.' },
];

export function OverviewSection() {
  return (
    <section id="overview" className="scroll-mt-20 px-6 py-24 sm:py-28 lg:px-8">
      <SectionHeading
        eyebrow="The journey"
        title="From question to resolution in one flow"
        description="A confidence-building path that takes employees from landing to a cited answer — with knowledge always one step away."
      />

      <motion.ol
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        className="relative mx-auto mt-16 flex max-w-6xl flex-col gap-8 lg:flex-row lg:items-start lg:gap-4"
      >
        {/* Connecting rail (decorative). Vertical on mobile, horizontal on desktop. */}
        <div
          className="absolute left-6 top-6 bottom-6 w-px bg-gradient-to-b from-brand-400/60 via-border to-transparent lg:left-0 lg:right-0 lg:top-6 lg:h-px lg:w-auto lg:bg-gradient-to-r"
          aria-hidden
        />

        {STEPS.map(({ icon: Icon, title, description }, i) => (
          <motion.li
            key={title}
            variants={fadeInUp}
            className="relative flex flex-1 items-start gap-4 lg:flex-col lg:items-center lg:text-center"
          >
            <span className="relative z-10 flex size-12 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-surface text-brand-600 shadow-sm dark:border-brand-900/60 dark:text-brand-300">
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
              <span
                className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-brand-600 text-2xs font-semibold text-white"
                aria-hidden
              >
                {i + 1}
              </span>
            </span>
            <div className="lg:mt-4">
              <h3 className="text-base font-semibold tracking-tight text-foreground">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-foreground-muted lg:mx-auto lg:max-w-[12rem]">
                {description}
              </p>
            </div>
          </motion.li>
        ))}
      </motion.ol>
    </section>
  );
}
