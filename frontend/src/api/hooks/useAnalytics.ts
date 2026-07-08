import { useMutation, useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import { qk } from '@/api/queryKeys';
import type { WireAnalyticsCount } from '@/api/types';

/**
 * Analytics hooks (Blueprint §25). `useAnalyticsSummary` returns event counts by
 * name for the admin analytics dashboard; `useEmitEvent` records a client-side
 * analytics event (page views, feature usage) so the summary reflects real use.
 */

export interface AnalyticsCount {
  name: string;
  count: number;
}

export function useAnalyticsSummary() {
  return useQuery({
    queryKey: qk.analytics.summary(),
    queryFn: async (): Promise<AnalyticsCount[]> => {
      return api.get<WireAnalyticsCount[]>('analytics/summary');
    },
  });
}

export interface EmitEventInput {
  name: string;
  targetType?: string;
  targetId?: string;
  properties?: Record<string, unknown>;
}

export function useEmitEvent() {
  return useMutation({
    mutationFn: (input: EmitEventInput) =>
      api.post('analytics/events', {
        body: {
          name: input.name,
          ...(input.targetType ? { target_type: input.targetType } : {}),
          ...(input.targetId ? { target_id: input.targetId } : {}),
          ...(input.properties ? { properties: input.properties } : {}),
        },
      }),
  });
}
