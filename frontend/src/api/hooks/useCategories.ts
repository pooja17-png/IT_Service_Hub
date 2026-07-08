import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toKnowledgeCategory } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WireCategory, WirePage } from '@/api/types';
import type { KnowledgeCategory } from '@/types';

/**
 * Taxonomy hooks (Blueprint §11). Categories drive the left-rail filters across
 * the knowledge/videos/newsletters portals. Counts are not returned by the list
 * endpoint, so they default to 0 here; a category-with-counts endpoint would
 * populate them later.
 */

export function useCategories(params: ListParams = { pageSize: 100 }) {
  return useQuery({
    queryKey: qk.categories.list(params),
    // Categories rarely change; cache them longer than the default.
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<KnowledgeCategory[]> => {
      const page = await api.get<WirePage<WireCategory>>('taxonomy/categories', {
        query: params,
      });
      return page.items.map((c) => toKnowledgeCategory(c));
    },
  });
}
