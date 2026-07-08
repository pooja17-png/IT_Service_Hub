import { useCallback, useSyncExternalStore } from 'react';

import type { ID } from '@/types';

/**
 * useRecentlyViewed — UI-only "recently viewed articles" history, persisted in
 * localStorage and shared across consumers via a tiny external store (same
 * pattern as useBookmarks). The article detail page records a view; the KB
 * discovery zone reads the list. Most-recent-first, de-duplicated, capped.
 * Replaced by per-user API reads later.
 */

const STORAGE_KEY = 'ish.recentlyViewed.v1';
const MAX_ITEMS = 6;

function readStorage(): readonly ID[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is ID => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

let recent: readonly ID[] = readStorage();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function persist(next: readonly ID[]) {
  recent = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage may be unavailable — in-session state still works. */
  }
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      recent = readStorage();
      emit();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getSnapshot(): readonly ID[] {
  return recent;
}

export interface UseRecentlyViewedResult {
  readonly recentIds: readonly ID[];
  /** Record an article as just viewed (moves it to the front). */
  record: (id: ID) => void;
  clear: () => void;
}

export function useRecentlyViewed(): UseRecentlyViewedResult {
  const recentIds = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const record = useCallback((id: ID) => {
    const next = [id, ...recent.filter((existing) => existing !== id)].slice(0, MAX_ITEMS);
    // Skip the write if nothing actually changed (avoids redundant renders).
    if (next.length === recent.length && next.every((v, i) => v === recent[i])) return;
    persist(next);
  }, []);

  const clear = useCallback(() => persist([]), []);

  return { recentIds, record, clear };
}
