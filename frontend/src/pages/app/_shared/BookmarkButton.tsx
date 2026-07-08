import { Bookmark } from 'lucide-react';

import { cn } from '@/lib/utils';

interface BookmarkButtonProps {
  bookmarked: boolean;
  onToggle: () => void;
  /** Accessible label context, e.g. the video/newsletter title. */
  label: string;
  /** Compact icon-only (cards) vs. labelled (detail header). */
  variant?: 'icon' | 'labelled';
  className?: string;
}

/**
 * BookmarkButton — the shared bookmark affordance for the Videos and Newsletters
 * modules, matching the Knowledge Base bookmark exactly (fill + "pop" scale on
 * toggle; meaning never relies on color alone, §27). Kept in `_shared` so the
 * three new modules don't cross-import from the KB feature folder.
 */
export function BookmarkButton({
  bookmarked,
  onToggle,
  label,
  variant = 'icon',
  className,
}: BookmarkButtonProps) {
  const handleClick = (event: React.MouseEvent) => {
    // Cards wrap this in a link/clickable region — never let it navigate.
    event.preventDefault();
    event.stopPropagation();
    onToggle();
  };

  if (variant === 'labelled') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={bookmarked}
        className={cn(
          'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.97]',
          bookmarked
            ? 'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200'
            : 'border-border bg-surface text-foreground-muted hover:border-brand-200 hover:text-brand-700 dark:hover:border-brand-800 dark:hover:text-brand-200',
          className,
        )}
      >
        <Bookmark
          className={cn('size-4 transition-transform duration-200', bookmarked && 'scale-110 fill-current')}
          aria-hidden
        />
        {bookmarked ? 'Bookmarked' : 'Bookmark'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? `Remove bookmark: ${label}` : `Bookmark: ${label}`}
      className={cn(
        'flex size-8 items-center justify-center rounded-lg border transition-all duration-200 active:scale-90',
        bookmarked
          ? 'border-brand-200 bg-brand-50 text-brand-600 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-300'
          : 'border-transparent bg-surface-muted text-foreground-subtle hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/50 dark:hover:text-brand-300',
        className,
      )}
    >
      <Bookmark
        className={cn('size-4 transition-transform duration-200', bookmarked && 'scale-110 fill-current')}
        aria-hidden
      />
    </button>
  );
}
