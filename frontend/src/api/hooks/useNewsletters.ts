import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toNewsletter } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WireNewsletter, WireNewsletterSummary, WirePage } from '@/api/types';
import type { Newsletter } from '@/types';

/** Newsletter data hooks (Blueprint §16): list published issues + read one. */

export interface NewsletterListResult {
  items: Newsletter[];
  total: number;
  page: number;
  pageSize: number;
}

export function useNewsletters(params: ListParams = {}) {
  return useQuery({
    queryKey: qk.newsletters.list(params),
    queryFn: async (): Promise<NewsletterListResult> => {
      const page = await api.get<WirePage<WireNewsletterSummary>>('newsletters', {
        query: params,
      });
      return {
        items: page.items.map(toNewsletter),
        total: page.total,
        page: page.page,
        pageSize: page.page_size,
      };
    },
  });
}

/** The newsletter plus its body text (the reading layout renders the body). */
export interface NewsletterDetail {
  newsletter: Newsletter;
  body: string;
}

export function useNewsletter(id: string | undefined) {
  return useQuery({
    queryKey: qk.newsletters.detail(id ?? ''),
    enabled: !!id,
    queryFn: async (): Promise<NewsletterDetail> => {
      const w = await api.get<WireNewsletter>(`newsletters/${id}`);
      return { newsletter: toNewsletter(w), body: w.body ?? '' };
    },
  });
}
