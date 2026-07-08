import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { fadeInUp } from '@/lib/motion';

/**
 * CtaSection — the closing conversion band before the footer. A confident
 * brand-gradient panel (Blueprint §18.2 "purposeful accent") that restates
 * the value and drives to Login. Kept restrained: one panel, one primary
 * action, no marketing clutter.
 */
export function CtaSection() {
  return (
    <section className="px-6 pb-24 pt-4 sm:pb-28 lg:px-8">
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.4 }}
        className="bg-brand-gradient relative mx-auto max-w-5xl overflow-hidden rounded-3xl px-8 py-14 text-center shadow-xl sm:px-12 sm:py-16"
      >
        {/* Soft light layer + faint engineered grid for abstract enterprise depth. */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,255,255,0.16),transparent_70%)]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000,transparent_75%)]"
          aria-hidden
        />
        <div className="relative">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Give every employee an expert IT colleague
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-lg leading-relaxed text-white/85">
            Sign in to start resolving IT questions instantly — with answers you can trust.
          </p>
          <div className="mt-8 flex justify-center">
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="group border-transparent bg-white text-brand-700 hover:bg-white/90"
            >
              <Link to={ROUTES.login}>
                Login
                <ArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </Button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
