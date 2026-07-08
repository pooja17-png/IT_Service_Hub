import { rawEnv } from './env';

/**
 * Static, non-secret product metadata.
 *
 * Product-level constants that are stable across environments live here so they
 * have a single home. Values that legitimately vary per environment (name,
 * version) are sourced from `rawEnv`, never hardcoded per-environment in code.
 */
export const appConfig = {
  name: rawEnv.VITE_APP_NAME,
  shortName: 'ISH',
  version: rawEnv.VITE_APP_VERSION,
  description: 'Enterprise AI-Powered IT Self-Service Platform',
  themeStorageKey: 'ish-theme',
  supportEscalationUrl: '#', // Wired to the ticketing system in a later sprint.
  /** Product inception year — used for the footer copyright line. */
  foundedISO: '2026-01-01',
} as const;

export type AppConfig = typeof appConfig;
