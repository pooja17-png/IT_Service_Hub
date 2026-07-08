import { BookmarkX, FolderOpen, SearchX, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/feedback';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

/** Which empty scenario the KB grid is in (Blueprint §19.2 empty states teach). */
export type KbEmptyKind = 'no-results' | 'no-bookmarks' | 'no-category' | 'no-articles';

interface KbEmptyStateProps {
  kind: KbEmptyKind;
  query?: string | undefined;
  categoryLabel?: string | undefined;
  onClearFilters: () => void;
}

/**
 * KbEmptyState — a purpose-built empty state for each way the KB grid can come
 * up dry. Every variant offers a next action so the user is never at a dead end
 * (Blueprint §16.2 "never a dead end"): search offers the AI assistant, filters
 * offer a reset, bookmarks explain how to add one.
 */
export function KbEmptyState({ kind, query, categoryLabel, onClearFilters }: KbEmptyStateProps) {
  if (kind === 'no-bookmarks') {
    return (
      <EmptyState
        icon={BookmarkX}
        title="No bookmarks yet"
        description="Bookmark articles to build your personal shortlist. Tap the bookmark icon on any card to save it here."
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            Browse all articles
          </Button>
        }
      />
    );
  }

  if (kind === 'no-category') {
    return (
      <EmptyState
        icon={FolderOpen}
        title={`Nothing in ${categoryLabel ?? 'this category'} yet`}
        description="This category doesn’t have published articles matching your filters. Try adjusting them or browse everything."
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  }

  if (kind === 'no-articles') {
    return (
      <EmptyState
        icon={FolderOpen}
        title="No articles published yet"
        description="Once your IT team publishes knowledge articles, they’ll appear here, searchable and ready."
      />
    );
  }

  // no-results (query-driven)
  return (
    <EmptyState
      icon={SearchX}
      title={query ? `No results for “${query.trim()}”` : 'No matching articles'}
      description="We couldn’t find an article that matches. Try different keywords, clear your filters, or ask the AI Assistant for a grounded answer."
      action={
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="secondary" onClick={onClearFilters}>
            Clear filters
          </Button>
          <Button asChild leftIcon={<Sparkles />}>
            <Link to={ROUTES.app.assistant}>Ask the AI Assistant</Link>
          </Button>
        </div>
      }
    />
  );
}
