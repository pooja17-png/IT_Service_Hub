import { motion } from 'framer-motion';
import { Bell, Bookmark, BookOpen, History, Newspaper, Video, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ROUTES } from '@/constants/routes';
import { staggerContainer, staggerItem } from '@/lib/motion';

interface QuickAction {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  /** Small tinting per card, kept within the brand/semantic families. */
  tone: 'brand' | 'info' | 'success' | 'warning' | 'accent' | 'neutral';
}

const actions: readonly QuickAction[] = [
  {
    label: 'Knowledge Base',
    description: 'Guides & how-tos',
    href: ROUTES.app.knowledge,
    icon: BookOpen,
    tone: 'brand',
  },
  {
    label: 'Training Videos',
    description: 'Watch & learn',
    href: ROUTES.app.videos,
    icon: Video,
    tone: 'accent',
  },
  {
    label: 'IT News',
    description: 'Latest updates',
    href: ROUTES.app.newsletters,
    icon: Newspaper,
    tone: 'info',
  },
  {
    label: 'Alerts',
    description: 'Active notices',
    href: ROUTES.app.alerts,
    icon: Bell,
    tone: 'warning',
  },
  {
    label: 'Bookmarks',
    description: 'Saved for later',
    href: ROUTES.app.knowledge,
    icon: Bookmark,
    tone: 'success',
  },
  {
    label: 'My Recent Searches',
    description: 'Pick up where you left off',
    href: ROUTES.app.search,
    icon: History,
    tone: 'neutral',
  },
];

const toneClasses: Record<QuickAction['tone'], string> = {
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300',
  accent: 'bg-accent-50 text-accent-600 dark:bg-accent-900/40 dark:text-accent-300',
  info: 'bg-info-subtle text-info',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning-foreground',
  neutral: 'bg-surface-muted text-foreground-muted',
};

/**
 * QuickActions — the primary jump-off grid (Blueprint §13.2). Enterprise cards
 * with a tinted professional icon, label, and short description. Each lifts on
 * hover; the grid reveals card-by-card via the shared stagger variants.
 */
export function QuickActions() {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6"
    >
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <motion.div key={action.label} variants={staggerItem}>
            <Link
              to={action.href}
              className="group border-border bg-surface hover:border-brand-200 dark:hover:border-brand-800 flex h-full flex-col gap-3 rounded-xl border p-4 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <span
                className={`flex size-11 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${toneClasses[action.tone]}`}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="text-foreground block truncate text-sm font-semibold">
                  {action.label}
                </span>
                <span className="text-foreground-muted mt-0.5 block truncate text-xs">
                  {action.description}
                </span>
              </span>
            </Link>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
