/**
 * Query-key factory — the single source of truth for TanStack Query cache keys.
 *
 * Centralizing keys keeps invalidation correct and refactor-safe: a mutation
 * invalidates `qk.knowledge.lists()` and every article-list query updates, with
 * no stringly-typed keys scattered across hooks.
 */

/** Common list parameters shared by collection endpoints. */
export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  [key: string]: string | number | boolean | undefined;
}

export const qk = {
  me: ['me'] as const,

  knowledge: {
    all: ['knowledge'] as const,
    lists: () => [...qk.knowledge.all, 'list'] as const,
    list: (params: ListParams) => [...qk.knowledge.lists(), params] as const,
    detail: (id: string) => [...qk.knowledge.all, 'detail', id] as const,
  },
  videos: {
    all: ['videos'] as const,
    lists: () => [...qk.videos.all, 'list'] as const,
    list: (params: ListParams) => [...qk.videos.lists(), params] as const,
    detail: (id: string) => [...qk.videos.all, 'detail', id] as const,
  },
  newsletters: {
    all: ['newsletters'] as const,
    lists: () => [...qk.newsletters.all, 'list'] as const,
    list: (params: ListParams) => [...qk.newsletters.lists(), params] as const,
    detail: (id: string) => [...qk.newsletters.all, 'detail', id] as const,
  },
  alerts: {
    all: ['alerts'] as const,
    lists: () => [...qk.alerts.all, 'list'] as const,
    list: (params: ListParams) => [...qk.alerts.lists(), params] as const,
    detail: (id: string) => [...qk.alerts.all, 'detail', id] as const,
  },
  categories: {
    all: ['categories'] as const,
    list: (params?: ListParams) => [...qk.categories.all, 'list', params ?? {}] as const,
  },
  search: {
    all: ['search'] as const,
    query: (q: string, scope?: string) => [...qk.search.all, q, scope ?? 'all'] as const,
    history: (params?: ListParams) => [...qk.search.all, 'history', params ?? {}] as const,
  },
  ai: {
    all: ['ai'] as const,
    conversation: (id: string) => [...qk.ai.all, 'conversation', id] as const,
    analytics: () => [...qk.ai.all, 'analytics'] as const,
  },
  bookmarks: {
    all: ['bookmarks'] as const,
    list: (params?: ListParams) => [...qk.bookmarks.all, 'list', params ?? {}] as const,
  },
  activity: {
    all: ['activity'] as const,
    me: (params?: ListParams) => [...qk.activity.all, 'me', params ?? {}] as const,
  },
  users: {
    all: ['users'] as const,
    lists: () => [...qk.users.all, 'list'] as const,
    list: (params: ListParams) => [...qk.users.lists(), params] as const,
    detail: (id: string) => [...qk.users.all, 'detail', id] as const,
  },
  analytics: {
    all: ['analytics'] as const,
    summary: () => [...qk.analytics.all, 'summary'] as const,
    events: (params?: ListParams) => [...qk.analytics.all, 'events', params ?? {}] as const,
  },
} as const;
