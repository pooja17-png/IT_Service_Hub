import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toActivityEntry } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WireActivity, WirePage } from '@/api/types';
import type { ActivityEntry } from '@/types';

/**
 * Activity-tracking hooks (Blueprint §13.5). `useMyActivity` reads the signed-in
 * user's timeline; `useRecordActivity` emits an event (view/search/bookmark/…)
 * so the dashboard "recent activity" and admin analytics reflect real usage.
 */

export function useMyActivity(params: ListParams = { pageSize: 10 }) {
  return useQuery({
    queryKey: qk.activity.me(params),
    queryFn: async (): Promise<ActivityEntry[]> => {
      const page = await api.get<WirePage<WireActivity>>('activity/me', { query: params });
      return page.items.map(toActivityEntry);
    },
  });
}

export interface RecordActivityInput {
  activityType: string;
  targetType?: string;
  targetId?: string;
  label?: string;
  context?: Record<string, unknown>;
}

export function useRecordActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RecordActivityInput) =>
      api.post<WireActivity>('activity', {
        body: {
          activity_type: input.activityType,
          ...(input.targetType ? { target_type: input.targetType } : {}),
          ...(input.targetId ? { target_id: input.targetId } : {}),
          ...(input.label ? { label: input.label } : {}),
          ...(input.context ? { context: input.context } : {}),
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.activity.all }),
  });
}
