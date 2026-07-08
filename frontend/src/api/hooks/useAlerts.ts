import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toAlert } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WireAlert, WireAlertSummary, WirePage } from '@/api/types';
import type { ITAlert } from '@/types';

/** Alert data hooks (Blueprint §17): list published alerts + read one. */

export interface AlertListResult {
  items: ITAlert[];
  total: number;
  page: number;
  pageSize: number;
}

export function useAlerts(params: ListParams = {}) {
  return useQuery({
    queryKey: qk.alerts.list(params),
    queryFn: async (): Promise<AlertListResult> => {
      const page = await api.get<WirePage<WireAlertSummary>>('alerts', { query: params });
      return {
        items: page.items.map(toAlert),
        total: page.total,
        page: page.page,
        pageSize: page.page_size,
      };
    },
  });
}

/** The alert plus its body text. */
export interface AlertDetail {
  alert: ITAlert;
  body: string;
}

export function useAlert(id: string | undefined) {
  return useQuery({
    queryKey: qk.alerts.detail(id ?? ''),
    enabled: !!id,
    queryFn: async (): Promise<AlertDetail> => {
      const w = await api.get<WireAlert>(`alerts/${id}`);
      return { alert: toAlert(w), body: w.body ?? '' };
    },
  });
}
