import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toVideo } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WirePage, WireVideo, WireVideoSummary } from '@/api/types';
import type { TrainingVideo } from '@/types';

/**
 * Training-video data hooks (Blueprint §15). Mirrors the knowledge hooks: list
 * published videos with server-side filtering, load one with its transcript, and
 * record a view.
 */

export interface VideoListResult {
  items: TrainingVideo[];
  total: number;
  page: number;
  pageSize: number;
}

export function useVideos(params: ListParams = {}) {
  return useQuery({
    queryKey: qk.videos.list(params),
    queryFn: async (): Promise<VideoListResult> => {
      const page = await api.get<WirePage<WireVideoSummary>>('videos', { query: params });
      return {
        items: page.items.map(toVideo),
        total: page.total,
        page: page.page,
        pageSize: page.page_size,
      };
    },
  });
}

export function useVideo(id: string | undefined) {
  return useQuery({
    queryKey: qk.videos.detail(id ?? ''),
    enabled: !!id,
    queryFn: async (): Promise<TrainingVideo> => toVideo(await api.get<WireVideo>(`videos/${id}`)),
  });
}

export function useRecordVideoView() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<WireVideo>(`videos/${id}/view`),
    onSuccess: (w) => {
      qc.setQueryData(qk.videos.detail(w.id), toVideo(w));
    },
  });
}
