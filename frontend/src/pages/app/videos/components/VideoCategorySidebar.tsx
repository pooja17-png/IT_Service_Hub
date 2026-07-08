import { Bookmark, Clock, LayoutGrid, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { KnowledgeCategory } from '@/types';

import type { VideoSort } from '../video-filters';

interface VideoCategorySidebarProps {
  categories: readonly KnowledgeCategory[];
  activeCategory: string | null;
  onCategoryChange: (value: string | null) => void;
  sort: VideoSort;
  onSortChange: (sort: VideoSort) => void;
  bookmarkedOnly: boolean;
  onBookmarkedOnlyChange: (value: boolean) => void;
  bookmarkCount: number;
}

interface QuickViewButtonProps {
  icon: LucideIcon;
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}

function QuickViewButton({ icon: Icon, label, count, active, onClick }: QuickViewButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        active
          ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-200'
          : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="flex-1 text-left">{label}</span>
      {typeof count === 'number' && (
        <span className="text-xs tabular-nums text-foreground-subtle">{count}</span>
      )}
    </button>
  );
}

/**
 * VideoCategorySidebar — the persistent left rail of the Videos browse view
 * (Blueprint §12.1 left sidebar filters). Groups quick views (Most watched,
 * Recently added, Bookmarks) above the browsable category list. Selecting a
 * category filters the grid; the quick views set the sort or the bookmarks
 * filter. On mobile this is rendered inside the filter drawer. Mirrors the KB
 * CategorySidebar so both modules share one visual language.
 */
export function VideoCategorySidebar({
  categories,
  activeCategory,
  onCategoryChange,
  sort,
  onSortChange,
  bookmarkedOnly,
  onBookmarkedOnlyChange,
  bookmarkCount,
}: VideoCategorySidebarProps) {
  return (
    <nav aria-label="Video categories" className="flex flex-col gap-6">
      {/* Quick views */}
      <div>
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
          Browse
        </p>
        <div className="flex flex-col gap-0.5">
          <QuickViewButton
            icon={LayoutGrid}
            label="All videos"
            active={!activeCategory && !bookmarkedOnly && sort !== 'popular' && sort !== 'recent'}
            onClick={() => {
              onCategoryChange(null);
              onBookmarkedOnlyChange(false);
              onSortChange('relevance');
            }}
          />
          <QuickViewButton
            icon={TrendingUp}
            label="Most watched"
            active={sort === 'popular' && !bookmarkedOnly}
            onClick={() => {
              onBookmarkedOnlyChange(false);
              onSortChange('popular');
            }}
          />
          <QuickViewButton
            icon={Clock}
            label="Recently added"
            active={sort === 'recent' && !bookmarkedOnly}
            onClick={() => {
              onBookmarkedOnlyChange(false);
              onSortChange('recent');
            }}
          />
          <QuickViewButton
            icon={Bookmark}
            label="Bookmarks"
            count={bookmarkCount}
            active={bookmarkedOnly}
            onClick={() => onBookmarkedOnlyChange(!bookmarkedOnly)}
          />
        </div>
      </div>

      {/* Categories */}
      <div>
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
          Categories
        </p>
        <div className="flex flex-col gap-0.5">
          {categories.map((category) => {
            const active = activeCategory === category.value;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onCategoryChange(active ? null : category.value)}
                aria-pressed={active}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
                  active
                    ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-950/50 dark:text-brand-200'
                    : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full transition-colors',
                    active ? 'bg-brand-500' : 'bg-border-strong',
                  )}
                  aria-hidden
                />
                <span className="flex-1 text-left">{category.label}</span>
                <span className="text-xs tabular-nums text-foreground-subtle">{category.count}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
