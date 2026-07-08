import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';

import {
  useBookmarksList,
  useCreateBookmark,
  useDeleteBookmark,
} from '@/api/hooks';
import { useAuth } from '@/auth';
import type { ID } from '@/types';

/**
 * useBookmarks — per-user bookmarks, server-backed (Blueprint §13.4).
 *
 * This replaces the original localStorage implementation with the real
 * `/bookmarks` API while keeping the exact same interface, so every call site
 * (article cards, the article page, the KB filters) works unchanged. Bookmarks
 * are keyed server-side by (contentType, contentId); the UI toggles by content
 * id, and this hook maps an id back to its bookmark row for deletion.
 *
 * `toggle(id, contentType?)` defaults the type to "article" (the KB is the
 * dominant surface); video/newsletter/alert call sites pass their type. The
 * toggle updates optimistically via React Query cache invalidation.
 */

export type BookmarkContentType = 'article' | 'video' | 'newsletter' | 'alert';

export interface UseBookmarksResult {
  readonly bookmarkIds: ReadonlySet<ID>;
  readonly count: number;
  readonly isLoading: boolean;
  isBookmarked: (id: ID) => boolean;
  toggle: (id: ID, contentType?: BookmarkContentType) => void;
}

export function useBookmarks(): UseBookmarksResult {
  const { status } = useAuth();
  const enabled = status === 'authenticated';

  const { data: bookmarks = [], isLoading } = useBookmarksList();
  const createBookmark = useCreateBookmark();
  const deleteBookmark = useDeleteBookmark();

  // Map content id -> bookmark row id (for deletion) and the id set (for lookup).
  const { bookmarkIds, rowByContentId } = useMemo(() => {
    const ids = new Set<ID>();
    const rows = new Map<ID, string>();
    for (const b of bookmarks) {
      ids.add(b.contentId);
      rows.set(b.contentId, b.id);
    }
    const readonlyIds: ReadonlySet<ID> = ids;
    return { bookmarkIds: readonlyIds, rowByContentId: rows };
  }, [bookmarks]);

  const isBookmarked = useCallback((id: ID) => bookmarkIds.has(id), [bookmarkIds]);

  const toggle = useCallback(
    (id: ID, contentType: BookmarkContentType = 'article') => {
      if (!enabled) return;
      const rowId = rowByContentId.get(id);
      if (rowId) {
        deleteBookmark.mutate(rowId, {
          onSuccess: () => toast.success('Removed from bookmarks.'),
          onError: () => toast.error('Couldn’t remove the bookmark. Please try again.'),
        });
      } else {
        createBookmark.mutate(
          { contentType, contentId: id },
          {
            onSuccess: () => toast.success('Saved to bookmarks.'),
            onError: () => toast.error('Couldn’t save the bookmark. Please try again.'),
          },
        );
      }
    },
    [enabled, rowByContentId, createBookmark, deleteBookmark],
  );

  return {
    bookmarkIds,
    count: bookmarkIds.size,
    isLoading,
    isBookmarked,
    toggle,
  };
}
