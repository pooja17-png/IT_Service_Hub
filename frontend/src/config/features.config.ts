import { rawEnv } from './env';

/**
 * Feature flags — toggle capabilities WITHOUT code changes.
 *
 * Consume via `config.features.<flag>` (or `isFeatureEnabled('<flag>')`).
 * Never gate a feature on `import.meta.env` or an ad-hoc boolean at the call
 * site; add the flag here so every environment can flip it from config alone.
 */
export const featureFlags = {
  mockData: rawEnv.VITE_ENABLE_MOCK_DATA,
  ai: rawEnv.VITE_ENABLE_AI,
  analytics: rawEnv.VITE_ENABLE_ANALYTICS,
  notifications: rawEnv.VITE_ENABLE_NOTIFICATIONS,
  feedback: rawEnv.VITE_ENABLE_FEEDBACK,
  videoUpload: rawEnv.VITE_ENABLE_VIDEO_UPLOAD,
  newsletter: rawEnv.VITE_ENABLE_NEWSLETTER,
  maintenanceMode: rawEnv.VITE_ENABLE_MAINTENANCE_MODE,
  debugMode: rawEnv.VITE_ENABLE_DEBUG_MODE,
} as const;

export type FeatureFlags = typeof featureFlags;
export type FeatureFlag = keyof FeatureFlags;

/** Typed feature check — the single way to branch on a flag. */
export const isFeatureEnabled = (flag: FeatureFlag): boolean => featureFlags[flag];
