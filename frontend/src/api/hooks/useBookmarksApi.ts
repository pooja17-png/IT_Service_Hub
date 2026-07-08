import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toBookmark, type BookmarkItem } from '@/api/adapters';
import { qk } from '@/api/queryKeys';
import type { WireBookmark, WireContentType, WirePage } from '@/api/types';

/**
 * Per-user bookmark hooks (Blueprint §13.4) — the server-backed replacement for
 * the old localStorage `useBookmarks`. Bookmarks are keyed by (contentType,
 * contentId); the UI toggles by content id and this layer maps to the bookmark
 * row id for deletion.
 */

export function useBookmarksList() {
  return useQuery({
    queryKey: qk.bookmarks.list({ pageSize: 100 }),
    queryFn: async (): Promise<BookmarkItem[]> => {
      const page = await api.get<WirePage<WireBookmark>>('bookmarks', {
        query: { page_size: 100 },
      });
      return page.items.map(toBookmark);
    },
  });
}

export interface CreateBookmarkInput {
  contentType: WireContentType;
  contentId: string;
  title?: string;
}

export function useCreateBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBookmarkInput) =>
      api.post<WireBookmark>('bookmarks', {
        body: {
          content_type: input.contentType,
          content_id: input.contentId,
          ...(input.title ? { title: input.title } : {}),
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.bookmarks.all }),
  });
}

export function useDeleteBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookmarkId: string) =>
      api.delete<{ message: string }>(`bookmarks/${bookmarkId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.bookmarks.all }),
  });
}
