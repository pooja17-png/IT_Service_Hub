import { useCallback, useSyncExternalStore } from 'react';

import type { ID } from '@/types';

/**
 * useVideoProgress — UI-only per-video watch progress, persisted in localStorage
 * and shared across consumers via a tiny external store (same pattern as
 * useBookmarks / useRecentlyViewed). Powers the "Continue learning" rail and the
 * per-card progress bars. Replaced by a per-user API in a later sprint.
 */

const STORAGE_KEY = 'ish.videoProgress.v1';

type ProgressMap = Readonly<Record<ID, number>>;

function readStorage(): ProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedDemoProgress();
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const entries = Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, number] => typeof entry[1] === 'number',
      );
      return Object.fromEntries(entries);
    }
    return {};
  } catch {
    return {};
  }
}

/**
 * Seed a little demo progress on first load so "Continue learning" is populated
 * for the leadership demo (Blueprint §33.4). Only used when nothing is stored.
 */
function seedDemoProgress(): ProgressMap {
  return { vid_001: 45, vid_003: 70, vid_006: 20 };
}

let progress: ProgressMap = readStorage();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function persist(next: ProgressMap) {
  progress = next;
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
      progress = readStorage();
      emit();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getSnapshot(): ProgressMap {
  return progress;
}

export interface UseVideoProgressResult {
  readonly progress: ProgressMap;
  /** Percent watched for a video (0 when untouched). */
  getPercent: (id: ID) => number;
  /** Set a video's watch progress (clamped 0–100). */
  setPercent: (id: ID, percent: number) => void;
}

export function useVideoProgress(): UseVideoProgressResult {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const setPercent = useCallback((id: ID, percent: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(percent)));
    if (progress[id] === clamped) return;
    persist({ ...progress, [id]: clamped });
  }, []);

  const getPercent = useCallback((id: ID) => snapshot[id] ?? 0, [snapshot]);

  return { progress: snapshot, getPercent, setPercent };
}
