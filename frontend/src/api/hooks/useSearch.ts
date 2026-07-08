import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toSearchResult, type SearchResultItem } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WirePage, WireSearchHistory, WireSearchResults } from '@/api/types';

/**
 * Unified search hooks (Blueprint §13). `useSearch` queries the corpus across
 * all content types (or a scope); it is enabled only for a non-empty query and
 * keeps previous results while the next query loads so the list doesn't flash.
 */

export interface SearchResult {
  query: string;
  total: number;
  hits: SearchResultItem[];
  mode: string;
}

export type SearchScope = 'article' | 'video' | 'newsletter' | 'alert';

export function useSearch(query: string, scope?: SearchScope) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: qk.search.query(trimmed, scope),
    enabled: trimmed.length > 0,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<SearchResult> => {
      const res = await api.get<WireSearchResults>('search', {
        query: { q: trimmed, ...(scope ? { scope } : {}) },
      });
      return {
        query: res.query,
        total: res.total,
        hits: res.hits.map(toSearchResult),
        mode: res.mode,
      };
    },
  });
}

/** The signed-in user's recent searches (for the search landing + assistant). */
export interface SearchHistoryEntry {
  id: string;
  query: string;
  resultCount: number;
  hadResults: boolean;
  createdAt: string;
}

export function useSearchHistory(params: ListParams = { pageSize: 10 }) {
  return useQuery({
    queryKey: qk.search.history(params),
    queryFn: async (): Promise<SearchHistoryEntry[]> => {
      const page = await api.get<WirePage<WireSearchHistory>>('search/history', {
        query: params,
      });
      return page.items.map((h) => ({
        id: h.id,
        query: h.query,
        resultCount: h.result_count,
        hadResults: h.had_results,
        createdAt: h.created_at,
      }));
    },
  });
}
