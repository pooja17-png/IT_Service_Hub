import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/client';
import { articleBody, toArticle } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WireArticle, WireArticleSummary, WirePage } from '@/api/types';
import type { KnowledgeArticle } from '@/types';

/**
 * Knowledge-base data hooks (Blueprint §14). `useArticles` lists published
 * articles (server-side search/sort/pagination); `useArticle` loads one with its
 * body; `useMarkHelpful`/`useRecordView` are engagement mutations that keep the
 * cached article fresh. All speak domain types — the API↔domain translation
 * happens in the adapters, so consuming components are unchanged from mock days.
 */

/** A listed article plus the paging envelope, for grids that show totals. */
export interface ArticleListResult {
  items: KnowledgeArticle[];
  total: number;
  page: number;
  pageSize: number;
}

export function useArticles(params: ListParams = {}) {
  return useQuery({
    queryKey: qk.knowledge.list(params),
    queryFn: async (): Promise<ArticleListResult> => {
      const page = await api.get<WirePage<WireArticleSummary>>('knowledge', {
        query: params,
      });
      return {
        items: page.items.map(toArticle),
        total: page.total,
        page: page.page,
        pageSize: page.page_size,
      };
    },
  });
}

/** The full article (list shape) + its rendered body text. */
export interface ArticleDetail {
  article: KnowledgeArticle;
  body: string;
}

export function useArticle(id: string | undefined) {
  return useQuery({
    queryKey: qk.knowledge.detail(id ?? ''),
    enabled: !!id,
    queryFn: async (): Promise<ArticleDetail> => {
      const w = await api.get<WireArticle>(`knowledge/${id}`);
      return { article: toArticle(w), body: articleBody(w) };
    },
  });
}

/** Increment the server-side view count (fire-and-forget from the detail view). */
export function useRecordArticleView() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<WireArticle>(`knowledge/${id}/view`),
    onSuccess: (w) => {
      qc.setQueryData(qk.knowledge.detail(w.id), {
        article: toArticle(w),
        body: articleBody(w),
      });
    },
  });
}

/** Mark an article helpful; refreshes its cached helpful count. */
export function useMarkArticleHelpful() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<WireArticle>(`knowledge/${id}/helpful`),
    onSuccess: (w) => {
      qc.setQueryData(qk.knowledge.detail(w.id), {
        article: toArticle(w),
        body: articleBody(w),
      });
      void qc.invalidateQueries({ queryKey: qk.knowledge.lists() });
    },
  });
}
