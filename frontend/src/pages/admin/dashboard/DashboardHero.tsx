import { Activity, Download, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui';
import { formatDate } from '@/lib/format';
import type { UserProfile } from '@/types';

/**
 * DashboardHero — the executive-briefing header of the Control Center. Sets the
 * "operations platform, not admin panel" tone with a brand-gradient band, a
 * live pulse, and top-level actions (Blueprint §18.3 premium surfaces).
 */
export function DashboardHero({ user, today }: { user: UserProfile; today: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand-gradient p-6 text-foreground-on-brand shadow-lg sm:p-8">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/70" />
              <span className="relative inline-flex size-2 rounded-full bg-white" />
            </span>
            Live · {formatDate(today)}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-white/80">
            Your platform is healthy. Self-service resolution is up and 3 knowledge gaps closed this
            week — here's the state of IT self-service across the enterprise.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <Button variant="secondary" size="md" className="border-white/30 bg-white/10 text-white hover:bg-white/20 dark:border-white/20" leftIcon={<Download />}>
            Export report
          </Button>
          <Button variant="secondary" size="md" className="border-transparent bg-white text-brand-700 hover:bg-white/90" leftIcon={<Sparkles />}>
            Ask AI for insights
          </Button>
        </div>
      </div>

      <div className="relative mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-4">
        {[
          { label: 'Resolution rate', value: '78.4%' },
          { label: 'Active now', value: '3,187' },
          { label: 'Tickets prevented', value: '12,960' },
          { label: 'AI satisfaction', value: '92.1%' },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center gap-2.5">
            <Activity className="size-4 shrink-0 text-white/70" aria-hidden />
            <div>
              <p className="text-lg font-semibold leading-none">{stat.value}</p>
              <p className="mt-1 text-2xs text-white/70">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
