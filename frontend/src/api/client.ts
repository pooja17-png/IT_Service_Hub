/**
 * HTTP client — the single seam between the app and the FastAPI backend.
 *
 * Responsibilities (nothing else in the app does these):
 *   - Build absolute URLs from `apiConfig` (no hardcoded hosts anywhere else).
 *   - Attach the Bearer access token to every request.
 *   - Unwrap the standard success envelope `{ success, data, meta }` → `data`.
 *   - Translate the error envelope into a typed {@link ApiError}.
 *   - Enforce a request timeout via `AbortController`.
 *   - Transparently refresh an expired access token once and retry (a single
 *     in-flight refresh is shared across concurrent 401s — no thundering herd).
 *
 * Consumers (React Query hooks) call `api.get('/knowledge', {...})` and receive
 * the already-unwrapped payload, fully typed.
 */

import { config } from '@/config';

import { ApiError, type ApiErrorDetail } from './errors';
import { tokenStore, type AuthTokens } from './tokenStore';

/** Backend success envelope. */
interface Envelope<T> {
  success: true;
  data: T;
  meta?: unknown;
}

/** Backend error envelope. */
interface ErrorEnvelope {
  success: false;
  error: { code: string; message: string; details?: ApiErrorDetail[] };
}

/** Options accepted by every request method. */
export interface RequestOptions {
  /** Query-string params; `undefined`/`null` values are skipped. */
  query?: Record<string, string | number | boolean | null | undefined>;
  /** JSON body (serialized automatically). Ignored for GET. */
  body?: unknown;
  /** Send without the Authorization header (login/refresh/public reads). */
  anonymous?: boolean;
  /** Raw `FormData` for multipart uploads (skips JSON serialization). */
  formData?: FormData;
  /** Per-request timeout override (ms). Defaults to `apiConfig.timeoutMs`. */
  timeoutMs?: number;
  /** Optional caller-supplied AbortSignal (composed with the timeout). */
  signal?: AbortSignal;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** camelCase the TokenPair from `/auth/login` and `/auth/refresh`. */
interface RawTokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}
function toAuthTokens(raw: RawTokenPair): AuthTokens {
  return {
    accessToken: raw.access_token,
    refreshToken: raw.refresh_token,
    expiresIn: raw.expires_in,
  };
}

/** Build a fully-qualified URL from a versioned path + query params. */
function buildUrl(path: string, query?: RequestOptions['query']): string {
  const base = /^https?:\/\//.test(path) ? path : config.api.endpoint(path);
  if (!query) return base;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    qs.append(key, String(value));
  }
  const suffix = qs.toString();
  return suffix ? `${base}?${suffix}` : base;
}

/**
 * A single in-flight refresh promise, shared across all callers so a burst of
 * concurrent 401s triggers exactly one `/auth/refresh` round-trip.
 */
let refreshInFlight: Promise<boolean> | null = null;

/** Called when the session becomes unrecoverable (refresh failed / reused). */
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(fn: (() => void) | null): void {
  onSessionExpired = fn;
}

/** Exchange the refresh token for a new pair. Returns success; never throws. */
async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = tokenStore.getRefreshToken();
  if (!refreshToken) return false;

  try {
    const res = await fetch(config.api.endpoint('auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as Envelope<RawTokenPair>;
    tokenStore.set(toAuthTokens(json.data));
    return true;
  } catch {
    return false;
  }
}

/** Ensure only one refresh runs at a time; subsequent callers await it. */
function ensureRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = refreshAccessToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function parseError(res: Response): Promise<ApiError> {
  let code = `http_${res.status}`;
  let message = res.statusText || 'Request failed';
  let details: ApiErrorDetail[] = [];
  try {
    const json = (await res.json()) as Partial<ErrorEnvelope>;
    if (json?.error) {
      code = json.error.code ?? code;
      message = json.error.message ?? message;
      details = json.error.details ?? [];
    }
  } catch {
    /* non-JSON error body — keep status-derived defaults */
  }
  return new ApiError(res.status, code, message, details);
}

async function request<T>(
  method: Method,
  path: string,
  options: RequestOptions = {},
  isRetry = false,
): Promise<T> {
  const { query, body, anonymous, formData, timeoutMs, signal } = options;

  const headers: Record<string, string> = {};
  if (!anonymous) {
    const token = tokenStore.getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let payload: BodyInit | undefined;
  if (formData) {
    payload = formData; // browser sets multipart boundary
  } else if (body !== undefined && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  // Compose the timeout with any caller signal.
  const timeoutController = new AbortController();
  const timer = setTimeout(
    () => timeoutController.abort(),
    timeoutMs ?? config.api.timeoutMs,
  );
  const composedSignal = signal
    ? anySignal([signal, timeoutController.signal])
    : timeoutController.signal;

  const init: RequestInit = { method, headers, signal: composedSignal };
  if (payload !== undefined) init.body = payload;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), init);
  } catch {
    if (timeoutController.signal.aborted) {
      throw new ApiError(0, 'timeout', 'The request timed out.');
    }
    throw new ApiError(0, 'network_error', 'Unable to reach the server.');
  } finally {
    clearTimeout(timer);
  }

  // 401 → attempt a one-shot transparent refresh + retry.
  if (res.status === 401 && !anonymous && !isRetry && tokenStore.getRefreshToken()) {
    const refreshed = await ensureRefresh();
    if (refreshed) return request<T>(method, path, options, true);
    tokenStore.clear();
    onSessionExpired?.();
    throw await parseError(res);
  }

  if (!res.ok) {
    const error = await parseError(res);
    if (error.isUnauthorized && !anonymous) onSessionExpired?.();
    throw error;
  }

  if (res.status === 204) return undefined as T;

  const json = (await res.json()) as Envelope<T>;
  return json.data;
}

/** Combine multiple AbortSignals into one (aborts when any aborts). */
function anySignal(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  for (const s of signals) {
    if (s.aborted) {
      controller.abort();
      break;
    }
    s.addEventListener('abort', onAbort, { once: true });
  }
  return controller.signal;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, options),
  post: <T>(path: string, options?: RequestOptions) => request<T>('POST', path, options),
  patch: <T>(path: string, options?: RequestOptions) => request<T>('PATCH', path, options),
  put: <T>(path: string, options?: RequestOptions) => request<T>('PUT', path, options),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, options),

  /** Auth helpers that need envelope→AuthTokens mapping live here. */
  auth: {
    async login(email: string, password: string): Promise<AuthTokens> {
      const raw = await request<RawTokenPair>('POST', 'auth/login', {
        body: { email, password },
        anonymous: true,
      });
      return toAuthTokens(raw);
    },
    async logout(): Promise<void> {
      const refreshToken = tokenStore.getRefreshToken();
      try {
        await request<{ message: string }>('POST', 'auth/logout', {
          body: { refresh_token: refreshToken },
        });
      } catch {
        /* best-effort server-side revocation; local clear happens regardless */
      }
    },
  },
};
