import { Search } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

interface GlobalSearchProps {
  className?: string;
  placeholder?: string;
}

/**
 * GlobalSearch — the always-present search entry in the top bar (Blueprint
 * §12.3 "Global search is always in the top bar"). UI ONLY in this sprint:
 * it renders the trigger and wires the `/` and Cmd/Ctrl+K keyboard shortcuts
 * to focus the field. Real search behavior arrives in a later sprint (§16).
 */
export function GlobalSearch({
  className,
  placeholder = 'Search knowledge, videos, alerts…',
}: GlobalSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      const isSlash = event.key === '/' && !isTyping;
      const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';

      if (isSlash || isCmdK) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className={cn('relative w-full max-w-md', className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle"
        aria-hidden
      />
      <input
        ref={inputRef}
        type="search"
        role="searchbox"
        aria-label="Global search"
        placeholder={placeholder}
        className={cn(
          'h-10 w-full rounded-lg border border-input bg-surface-muted/60 pl-9 pr-16 text-sm text-foreground',
          'transition-colors placeholder:text-foreground-subtle',
          'focus-visible:border-ring focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
        )}
      />
      <kbd
        className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded border border-border bg-surface px-1.5 py-0.5 text-2xs font-medium text-foreground-subtle sm:inline-flex"
        aria-hidden
      >
        ⌘K
      </kbd>
    </div>
  );
}
