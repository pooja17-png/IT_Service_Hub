import { rawEnv } from './env';

/**
 * AI configuration — UI-facing ONLY.
 *
 * The frontend never holds provider credentials or calls providers directly;
 * it talks to the backend, which owns keys and provider selection. This exists
 * so the UI can adapt (labels, icons, capability hints) to whichever provider
 * is active, and so switching providers is a config change, not a code change.
 */
export type AiProvider = 'gemini' | 'openai' | 'azure-openai' | 'claude' | 'ollama';

const PROVIDER_LABELS: Record<AiProvider, string> = {
  gemini: 'Google Gemini',
  openai: 'OpenAI',
  'azure-openai': 'Azure OpenAI',
  claude: 'Anthropic Claude',
  ollama: 'Ollama',
};

export const aiConfig = {
  /** Active provider (label only — backend enforces the real selection). */
  provider: rawEnv.VITE_AI_PROVIDER,
  /** Human-readable name for the active provider. */
  providerLabel: PROVIDER_LABELS[rawEnv.VITE_AI_PROVIDER],
  /** All providers the platform can be configured to use. */
  supportedProviders: Object.keys(PROVIDER_LABELS) as AiProvider[],
} as const;

export type AiConfig = typeof aiConfig;
