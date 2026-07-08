import { z } from 'zod';

/**
 * Environment parsing & validation — the ONE place that touches
 * `import.meta.env`. Everything else consumes the typed, validated objects
 * exported from `@/config`. This gives us:
 *
 *   - Fail-fast: a missing/invalid variable throws at boot with a clear message
 *     instead of surfacing as a mysterious runtime bug later.
 *   - Single source of truth: no component reads env vars directly, so there
 *     are no magic strings or hardcoded URLs scattered across the codebase.
 *
 * SECURITY: only VITE_-prefixed vars exist here and every one is shipped to the
 * browser. Never introduce a secret into this file or the frontend env files.
 */

/** Coerce a "true"/"false" string env var into a real boolean. */
const booleanFromString = (defaultValue: boolean) =>
  z
    .enum(['true', 'false'])
    .default(defaultValue ? 'true' : 'false')
    .transform((value) => value === 'true');

/** Optional URL: empty string means "unset" (fall back to a derived default). */
const optionalUrl = z
  .string()
  .default('')
  .refine((v) => v === '' || /^(https?|wss?):\/\//.test(v), {
    message: 'must be a valid http(s)/ws(s) URL or empty',
  });

const envSchema = z.object({
  // App identity
  VITE_APP_NAME: z.string().min(1).default('IT Service Hub'),
  VITE_APP_ENV: z
    .enum(['development', 'qa', 'staging', 'uat', 'production'])
    .default('development'),
  VITE_APP_VERSION: z.string().min(1).default('0.0.0-dev'),

  // API layer
  VITE_API_BASE_URL: z.string().url().default('http://localhost:8000/api'),
  VITE_API_VERSION: z.string().min(1).default('v1'),
  VITE_API_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  VITE_AUTH_BASE_URL: optionalUrl,
  VITE_UPLOAD_BASE_URL: optionalUrl,
  VITE_WS_BASE_URL: z.string().url().default('ws://localhost:8000/ws'),

  // Feature flags
  VITE_ENABLE_MOCK_DATA: booleanFromString(true),
  VITE_ENABLE_AI: booleanFromString(true),
  VITE_ENABLE_ANALYTICS: booleanFromString(true),
  VITE_ENABLE_NOTIFICATIONS: booleanFromString(true),
  VITE_ENABLE_FEEDBACK: booleanFromString(true),
  VITE_ENABLE_VIDEO_UPLOAD: booleanFromString(true),
  VITE_ENABLE_NEWSLETTER: booleanFromString(true),
  VITE_ENABLE_MAINTENANCE_MODE: booleanFromString(false),
  VITE_ENABLE_DEBUG_MODE: booleanFromString(false),

  // AI (UI-facing label only — never a credential)
  VITE_AI_PROVIDER: z
    .enum(['gemini', 'openai', 'azure-openai', 'claude', 'ollama'])
    .default('claude'),

  // Observability
  VITE_OBSERVABILITY_DSN: z.string().default(''),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  // Surface a clear, actionable message during boot (fail-fast).
  console.error(
    '❌ Invalid frontend environment configuration:',
    parsed.error.flatten().fieldErrors,
  );
  throw new Error(
    'Invalid frontend environment configuration. Check your .env / .env.[mode] file.',
  );
}

/**
 * Raw, validated environment values. Prefer the higher-level `config` service
 * (`@/config`) over reaching in here; this is exported mainly for that service
 * and a few low-level consumers.
 */
export const rawEnv = parsed.data;
export type RawEnv = typeof rawEnv;

/** Deployment environment name. */
export type AppEnvironment = RawEnv['VITE_APP_ENV'];

/**
 * Back-compat convenience view. Existing imports of `{ env }` keep working;
 * new code should prefer `config` from `@/config`.
 */
export const env = {
  appName: rawEnv.VITE_APP_NAME,
  appEnv: rawEnv.VITE_APP_ENV,
  appVersion: rawEnv.VITE_APP_VERSION,
  apiBaseUrl: rawEnv.VITE_API_BASE_URL,
  enableMockData: rawEnv.VITE_ENABLE_MOCK_DATA,
  isProduction: rawEnv.VITE_APP_ENV === 'production',
  isDevelopment: rawEnv.VITE_APP_ENV === 'development',
} as const;

export type Env = typeof env;
