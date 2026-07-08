/**
 * Centralized configuration service — the ONE entry point for all runtime
 * configuration in the frontend.
 *
 * Rules of the road (enterprise config discipline):
 *   - Components/hooks/services import `config` from here, never `import.meta.env`.
 *   - No hardcoded URLs, magic strings, or scattered feature checks.
 *   - Environment differences (local/qa/staging/uat/production) are resolved
 *     entirely by the .env.[mode] files feeding `env.ts` — never in code.
 *
 * Usage:
 *   import { config } from '@/config';
 *   fetch(config.api.endpoint('tickets'));
 *   if (config.features.ai) { ... }
 *   if (config.isProduction) { ... }
 */
import { aiConfig } from './ai.config';
import { apiConfig } from './api.config';
import { appConfig } from './app.config';
import { rawEnv } from './env';
import { featureFlags } from './features.config';

const appEnv = rawEnv.VITE_APP_ENV;

export const config = {
  /** Static product metadata (name, description, storage keys, …). */
  app: appConfig,

  /** Deployment environment. */
  env: appEnv,
  version: rawEnv.VITE_APP_VERSION,
  isDevelopment: appEnv === 'development',
  isQa: appEnv === 'qa',
  isStaging: appEnv === 'staging',
  isUat: appEnv === 'uat',
  isProduction: appEnv === 'production',

  /** All URLs the client talks to. */
  api: apiConfig,

  /** Feature flags. */
  features: featureFlags,

  /** AI provider (UI-facing). */
  ai: aiConfig,

  /** Observability (client error reporting). */
  observability: {
    dsn: rawEnv.VITE_OBSERVABILITY_DSN,
    enabled: rawEnv.VITE_OBSERVABILITY_DSN.length > 0,
  },
} as const;

export type Config = typeof config;

// Named re-exports for focused imports and back-compat.
export { appConfig } from './app.config';
export { apiConfig, type ApiConfig } from './api.config';
export { aiConfig, type AiConfig, type AiProvider } from './ai.config';
export {
  featureFlags,
  isFeatureEnabled,
  type FeatureFlags,
  type FeatureFlag,
} from './features.config';
export { env, rawEnv, type Env, type AppEnvironment } from './env';
