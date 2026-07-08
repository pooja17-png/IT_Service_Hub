import { rawEnv } from './env';

/**
 * Centralized API configuration.
 *
 * The single source of truth for every URL the client talks to. NO component,
 * hook, or service should hardcode an API/auth/upload/WebSocket/health/version
 * URL — build it from here. Adding a future microservice means adding one entry
 * to `services` below, not editing call sites.
 */

/** Join a base and path without doubling or dropping the slash. */
const join = (base: string, path: string): string =>
  `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

const apiBaseUrl = rawEnv.VITE_API_BASE_URL.replace(/\/+$/, '');
const apiVersion = rawEnv.VITE_API_VERSION;

/** Versioned API root, e.g. http://localhost:8000/api/v1 */
const versionedBaseUrl = join(apiBaseUrl, apiVersion);

/** Auth/upload may live on a different host; else derive from the API base. */
const authBaseUrl = rawEnv.VITE_AUTH_BASE_URL || join(versionedBaseUrl, 'auth');
const uploadBaseUrl = rawEnv.VITE_UPLOAD_BASE_URL || join(versionedBaseUrl, 'uploads');

export const apiConfig = {
  /** Unversioned API host root (e.g. for /health, /openapi.json). */
  baseUrl: apiBaseUrl,
  /** API version segment (e.g. "v1"). */
  version: apiVersion,
  /** Versioned API root — prefix for all versioned endpoints. */
  versionedBaseUrl,
  /** Request timeout in milliseconds. */
  timeoutMs: rawEnv.VITE_API_TIMEOUT_MS,

  /** Auth endpoints (may point at a dedicated auth host). */
  authBaseUrl,
  /** File upload endpoints (may point at a dedicated upload/storage host). */
  uploadBaseUrl,
  /** WebSocket base URL for real-time features. */
  wsBaseUrl: rawEnv.VITE_WS_BASE_URL.replace(/\/+$/, ''),

  /** Infra/meta endpoints. */
  healthUrl: join(apiBaseUrl, 'health'),
  versionUrl: join(versionedBaseUrl, 'version'),

  /**
   * Future microservices register their base URLs here so call sites stay
   * URL-free. Wire each to its own env var as services come online.
   */
  services: {
    // notifications: rawEnv.VITE_NOTIFICATIONS_BASE_URL,
    // search: rawEnv.VITE_SEARCH_BASE_URL,
  },

  /** Helper: build a fully-qualified versioned endpoint URL. */
  endpoint: (path: string): string => join(versionedBaseUrl, path),
  /** Helper: build a WebSocket channel URL. */
  wsChannel: (path: string): string => join(rawEnv.VITE_WS_BASE_URL, path),
} as const;

export type ApiConfig = typeof apiConfig;
