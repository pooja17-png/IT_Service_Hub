import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { duration, easeStandard, fadeInUp, staggerContainer } from '@/lib/motion';

import { HeroBackground } from './HeroBackground';

/**
 * HeroSection — the first, trust-building screen (Blueprint §S1, §18.3).
 * Large headline, supporting description, primary "Login" + secondary
 * "Explore Features" CTAs, over a premium layered ambient background.
 * A floating "grounded assistant" card gives an immediate, concrete sense
 * of the flagship AI experience without being a marketing gimmick.
 */
export function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden px-6 pb-20 pt-16 sm:pb-28 sm:pt-24 lg:px-8">
      <HeroBackground />

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="mx-auto flex max-w-3xl flex-col items-center text-center"
      >
        {/* Eyebrow / trust chip */}
        <motion.div variants={fadeInUp}>
          <span className="glass inline-flex items-center gap-2 rounded-full border-brand-100/80 px-3.5 py-1.5 text-xs font-medium text-foreground-muted shadow-xs dark:border-brand-900/50">
            <Sparkles className="size-3.5 text-brand-500" strokeWidth={1.75} aria-hidden />
            AI-powered IT self-service, grounded in your enterprise knowledge
          </span>
        </motion.div>

        <motion.h1
          variants={fadeInUp}
          className="mt-6 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]"
        >
          Resolve IT issues faster with an{' '}
          <span className="text-gradient-brand">expert AI colleague</span>
        </motion.h1>

        <motion.p
          variants={fadeInUp}
          className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-foreground-muted"
        >
          IT Service Hub gives every employee instant, self-service answers to common IT
          questions — powered by AI that responds only from your organization&rsquo;s approved
          knowledge, always with a source.
        </motion.p>

        <motion.div variants={fadeInUp} className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="group">
            <Link to={ROUTES.login}>
              Login
              <ArrowRight
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <a href="#features">Explore Features</a>
          </Button>
        </motion.div>

        <motion.p
          variants={fadeInUp}
          className="mt-6 inline-flex items-center gap-2 text-sm text-foreground-subtle"
        >
          <ShieldCheck className="size-4 text-success" strokeWidth={1.75} aria-hidden />
          Enterprise SSO &middot; Role-based access &middot; Every answer cited
        </motion.p>
      </motion.div>

      {/* Grounded-answer preview — a calm, concrete product moment. */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: duration.entrance, ease: easeStandard, delay: 0.35 }}
        className="mx-auto mt-16 max-w-2xl"
      >
        <div className="glass rounded-2xl p-2 shadow-xl">
          <div className="rounded-xl border border-border/60 bg-surface/85 p-5 text-left sm:p-6">
            <div className="flex items-center gap-2.5">
              <span
                className="bg-brand-gradient flex size-8 items-center justify-center rounded-lg text-white shadow-sm"
                aria-hidden
              >
                <Sparkles className="size-4" strokeWidth={1.75} />
              </span>
              <span className="text-sm font-medium text-foreground">Knowledge Assistant</span>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-success-subtle px-2 py-0.5 text-2xs font-medium text-success">
                <span className="size-1.5 rounded-full bg-success" aria-hidden />
                Grounded
              </span>
            </div>

            <p className="mt-4 text-sm text-foreground-muted">
              &ldquo;How do I set up the VPN on my new laptop?&rdquo;
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              Open the Company Portal, install <strong>SecureConnect</strong>, then sign in with
              your enterprise credentials and approve the MFA prompt. Full steps are in the guide
              below.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs text-foreground-muted">
                <span className="size-1.5 rounded-full bg-brand-500" aria-hidden />
                KB &middot; VPN Setup Guide
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs text-foreground-muted">
                <span className="size-1.5 rounded-full bg-accent-500" aria-hidden />
                Video &middot; Connecting Securely
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
