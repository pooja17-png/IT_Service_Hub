import { useCallback, useSyncExternalStore } from 'react';

/**
 * usePreferences — lightweight, client-side UI preferences for the demo
 * (email digests, alert notifications, reduced motion, compact density).
 *
 * These are cosmetic self-service toggles persisted to localStorage so a choice
 * survives a reload during a walkthrough. They are intentionally client-only —
 * a real deployment would sync them to the profile service — but the toggle
 * state is genuine (not a no-op), so the Settings screen feels live.
 */

export interface Preferences {
  emailDigest: boolean;
  alertNotifications: boolean;
  reducedMotion: boolean;
  compactDensity: boolean;
}

const STORAGE_KEY = 'itsh.preferences.v1';

const DEFAULTS: Preferences = {
  emailDigest: true,
  alertNotifications: true,
  reducedMotion: false,
  compactDensity: false,
};

function read(): Preferences {
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Preferences>) };
  } catch {
    return DEFAULTS;
  }
}

let current = read();
const listeners = new Set<() => void>();

function persist(next: Preferences): void {
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode) — keep the in-memory value */
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export interface UsePreferencesResult {
  readonly preferences: Preferences;
  set: (key: keyof Preferences, value: boolean) => void;
}

export function usePreferences(): UsePreferencesResult {
  const preferences = useSyncExternalStore(subscribe, () => current, () => current);
  const set = useCallback((key: keyof Preferences, value: boolean) => {
    persist({ ...current, [key]: value });
  }, []);
  return { preferences, set };
}
