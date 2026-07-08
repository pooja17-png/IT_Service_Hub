import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { Outlet } from 'react-router-dom';

import { Logo, ThemeToggle } from '@/components/common';
import { appConfig } from '@/config/app.config';
import { fadeInUp } from '@/lib/motion';

/**
 * AuthLayout — the premium split layout for public auth screens (Blueprint
 * §18.3 "Login: split layout — brand visual + focused form"). The brand panel
 * uses an animated gradient mesh + tasteful glass; the form side hosts routed
 * auth content via <Outlet>. Content (the login form) is a later sprint;
 * the LAYOUT is foundation and fully reusable.
 *
 * On mobile the brand panel collapses and only the form is shown (§28).
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Brand / experience panel — hidden on small screens. */}
      <aside className="bg-brand-mesh relative hidden overflow-hidden bg-brand-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* Soft animated ambient orbs — subtle, premium (§18.2). */}
        <motion.div
          aria-hidden
          className="absolute -left-24 top-16 size-80 rounded-full bg-brand-500/30 blur-3xl"
          animate={{ y: [0, 24, 0], opacity: [0.6, 0.9, 0.6] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden
          className="absolute -right-16 bottom-24 size-72 rounded-full bg-accent-500/25 blur-3xl"
          animate={{ y: [0, -20, 0], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />

        <Logo className="relative z-10 text-white [&_span]:text-white" />

        <div className="relative z-10 max-w-md">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur">
            <Sparkles className="size-3.5" />
            AI Knowledge Assistant
          </span>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Your expert IT colleague, available instantly.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Grounded, trustworthy answers from your organization’s approved knowledge — with
            citations you can rely on.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/50">
          © {appConfig.name}. Internal — Enterprise Confidential.
        </p>
      </aside>

      {/* Form panel. */}
      <main className="relative flex flex-col items-center justify-center bg-canvas px-6 py-12">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          className="w-full max-w-sm"
        >
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
}
