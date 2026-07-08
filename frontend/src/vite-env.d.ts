/// <reference types="vite/client" />

/**
 * Typed contract for the client environment.
 *
 * These mirror the variables parsed and validated in `src/config/env.ts`.
 * NOTHING in the app should read `import.meta.env` directly — consume the typed
 * `config` service from `@/config` instead.
 */
interface ImportMetaEnv {
  readonly VITE_APP_NAME: string;
  readonly VITE_APP_ENV: 'development' | 'qa' | 'staging' | 'uat' | 'production';
  readonly VITE_APP_VERSION: string;

  readonly VITE_API_BASE_URL: string;
  readonly VITE_API_VERSION: string;
  readonly VITE_API_TIMEOUT_MS: string;
  readonly VITE_AUTH_BASE_URL: string;
  readonly VITE_UPLOAD_BASE_URL: string;
  readonly VITE_WS_BASE_URL: string;

  readonly VITE_ENABLE_MOCK_DATA: string;
  readonly VITE_ENABLE_AI: string;
  readonly VITE_ENABLE_ANALYTICS: string;
  readonly VITE_ENABLE_NOTIFICATIONS: string;
  readonly VITE_ENABLE_FEEDBACK: string;
  readonly VITE_ENABLE_VIDEO_UPLOAD: string;
  readonly VITE_ENABLE_NEWSLETTER: string;
  readonly VITE_ENABLE_MAINTENANCE_MODE: string;
  readonly VITE_ENABLE_DEBUG_MODE: string;

  readonly VITE_AI_PROVIDER: string;
  readonly VITE_OBSERVABILITY_DSN: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
