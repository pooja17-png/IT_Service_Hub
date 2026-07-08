import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Clock,
  FileText,
  FolderOpen,
  Minus,
  Search,
  Shield,
  TrendingUp,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { ROUTES } from '@/constants/routes';
import { staggerContainer, staggerItem } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { KnowledgeArticle, KnowledgeCategory, TrendingIssue } from '@/types';

interface KnowledgeDiscoveryProps {
  suggestedSearches: readonly string[];
  trending: readonly TrendingIssue[];
  categories: readonly KnowledgeCategory[];
  recentlyViewed: readonly KnowledgeArticle[];
  /** Seed the search box with a query (encourages search-first). */
  onSearch: (query: string) => void;
  /** Filter the grid to a category. */
  onSelectCategory: (value: string) => void;
}

/** Icon per category label — reinforces meaning beyond text. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Security: Shield,
  Networking: Wifi,
  Email: FileText,
  Hardware: FolderOpen,
  Software: FolderOpen,
  'Access & Accounts': Shield,
  Troubleshooting: Search,
  'How-To Guides': FileText,
};

/**
 * KnowledgeDiscovery — the AI-first landing content shown beneath the search bar
 * when the user hasn't searched or filtered yet. It deliberately leads with
 * things to *ask* (Suggested Searches, Trending Issues) before things to
 * *browse* (Popular Categories), nudging users to search first (per the AI-first
 * enhancement). Recently Viewed appears only once the user has history.
 */
export function KnowledgeDiscovery({
  suggestedSearches,
  trending,
  categories,
  recentlyViewed,
  onSearch,
  onSelectCategory,
}: KnowledgeDiscoveryProps) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="flex flex-col gap-10"
    >
      {/* Suggested searches — lead with asking */}
      <motion.section variants={staggerItem}>
        <DiscoveryHeading icon={Search} title="Suggested searches" />
        <div className="flex flex-wrap gap-2.5">
          {suggestedSearches.map((search) => (
            <button
              key={search}
              type="button"
              onClick={() => onSearch(search)}
              className="group inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm text-foreground-muted shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 hover:shadow-sm dark:hover:border-brand-700 dark:hover:bg-brand-950/40 dark:hover:text-brand-200"
            >
              <Search className="size-3.5 text-foreground-subtle transition-colors group-hover:text-brand-500" aria-hidden />
              {search}
            </button>
          ))}
        </div>
      </motion.section>

      {/* Trending issues + Recently viewed side by side on wide screens */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Trending issues */}
        <motion.section variants={staggerItem}>
          <DiscoveryHeading icon={TrendingUp} title="Trending issues" hint="What colleagues are hitting now" />
          <ul className="flex flex-col gap-2">
            {trending.map((issue) => (
              <li key={issue.id}>
                <button
                  type="button"
                  onClick={() => onSearch(issue.query)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-border bg-surface p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
                    <TrendingUp className="size-4.5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                      {issue.label}
                    </p>
                    <p className="truncate text-xs text-foreground-subtle">{issue.category}</p>
                  </div>
                  <TrendPill issue={issue} />
                </button>
              </li>
            ))}
          </ul>
        </motion.section>

        {/* Recently viewed (optional — only with history) */}
        {recentlyViewed.length > 0 && (
          <motion.section variants={staggerItem}>
            <DiscoveryHeading icon={Clock} title="Recently viewed" />
            <ul className="flex flex-col gap-2">
              {recentlyViewed.map((article) => (
                <li key={article.id}>
                  <Link
                    to={ROUTES.app.knowledgeArticle(article.id)}
                    className="group flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-foreground-subtle transition-colors group-hover:bg-brand-50 group-hover:text-brand-600 dark:group-hover:bg-brand-950/50 dark:group-hover:text-brand-300">
                      <FileText className="size-4.5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                        {article.title}
                      </p>
                      <p className="truncate text-xs text-foreground-subtle">
                        {article.category} · {article.readingTimeMinutes} min read
                      </p>
                    </div>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-foreground-subtle opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.section>
        )}
      </div>

      {/* Popular categories — browsing is secondary */}
      <motion.section variants={staggerItem}>
        <DiscoveryHeading icon={FolderOpen} title="Popular categories" hint="Prefer to browse? Start here" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => {
            const Icon = CATEGORY_ICONS[category.value] ?? FolderOpen;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.value)}
                className="group flex flex-col items-start gap-3 rounded-xl border border-border bg-surface p-4 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-800"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-100 dark:bg-brand-950/50 dark:text-brand-300 dark:group-hover:bg-brand-950/70">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-brand-700 dark:group-hover:text-brand-200">
                    {category.label}
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-subtle">
                    {category.count} {category.count === 1 ? 'article' : 'articles'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </motion.section>
    </motion.div>
  );
}

function DiscoveryHeading({
  icon: Icon,
  title,
  hint,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <div>
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        {hint && <p className="text-xs text-foreground-subtle">{hint}</p>}
      </div>
    </div>
  );
}

/** Trend pill — direction shown with icon + label + color (never color alone). */
function TrendPill({ issue }: { issue: TrendingIssue }) {
  const isUp = issue.trend === 'up';
  const Icon = isUp ? TrendingUp : Minus;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
        isUp
          ? 'bg-success-subtle text-success'
          : 'bg-surface-muted text-foreground-muted',
      )}
    >
      <Icon className="size-3" aria-hidden />
      {issue.changeLabel}
    </span>
  );
}
