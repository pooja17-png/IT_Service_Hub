/**
 * Token store — the single home for the auth credential pair.
 *
 * The access token is a short-lived JWT (30 min) sent as a Bearer header on
 * every authenticated request; the refresh token is a long-lived opaque string
 * used to mint a fresh pair when the access token expires. Both are persisted to
 * `localStorage` so a page reload keeps the user signed in, and an in-memory
 * mirror avoids a `localStorage` read on every request.
 *
 * SECURITY NOTE: persisting tokens in `localStorage` is the pragmatic choice for
 * this internal SPA (the backend is Bearer-header only today — see
 * docs/INTEGRATION.md). A hardened deployment would move the refresh token to an
 * HttpOnly cookie; the backend already reserves the cookie settings for that. If
 * that lands, this module is the only place that changes.
 */

import { config } from '@/config';

/** The credential pair returned by login/refresh (camelCased at the edge). */
export interface AuthTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
  /** Access-token lifetime in seconds, as reported by the server. */
  readonly expiresIn: number;
}

const STORAGE_KEY = `${config.app.shortName.toLowerCase()}.auth.v1`;

/** Shape persisted to localStorage — includes an absolute expiry for refresh timing. */
interface PersistedTokens {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms when the access token expires. */
  expiresAt: number;
}

let memory: PersistedTokens | null = null;
let loaded = false;

/** Listeners notified whenever the tokens change (login/logout/refresh). */
const listeners = new Set<() => void>();

function readStorage(): PersistedTokens | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedTokens;
    if (!parsed?.accessToken || !parsed?.refreshToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

function ensureLoaded(): void {
  if (loaded) return;
  memory = readStorage();
  loaded = true;
}

function notify(): void {
  for (const fn of listeners) fn();
}

export const tokenStore = {
  /** Subscribe to token changes; returns an unsubscribe fn. */
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /** Current access token, or null when signed out. */
  getAccessToken(): string | null {
    ensureLoaded();
    return memory?.accessToken ?? null;
  },

  /** Current refresh token, or null when signed out. */
  getRefreshToken(): string | null {
    ensureLoaded();
    return memory?.refreshToken ?? null;
  },

  /** True when a credential pair is present (does not check expiry). */
  hasSession(): boolean {
    ensureLoaded();
    return memory !== null;
  },

  /** True when the access token is within `skewMs` of expiring (or gone). */
  isAccessTokenExpiring(skewMs = 30_000): boolean {
    ensureLoaded();
    if (!memory) return true;
    return Date.now() >= memory.expiresAt - skewMs;
  },

  /** Persist a fresh credential pair (login or refresh). */
  set(tokens: AuthTokens): void {
    const persisted: PersistedTokens = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: Date.now() + Math.max(0, tokens.expiresIn) * 1000,
    };
    memory = persisted;
    loaded = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      /* storage full / unavailable — in-memory session still works this tab */
    }
    notify();
  },

  /** Clear all credentials (logout / forced session end). */
  clear(): void {
    memory = null;
    loaded = true;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    notify();
  },
};

/** Cross-tab sync: adopt token changes made in another tab. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    memory = readStorage();
    loaded = true;
    notify();
  });
}
