/**
 * API layer barrel — the app's data-access surface.
 *
 *   import { api, useArticles, useAskAi, ApiError } from '@/api';
 *
 * Everything the UI needs to talk to the backend lives here: the HTTP client,
 * typed errors, the token store, domain adapters, query keys, and the React
 * Query hooks. Components import hooks; only the auth layer touches the client
 * directly.
 */
export { api, setSessionExpiredHandler, type RequestOptions } from './client';
export { ApiError, isApiError, type ApiErrorCode, type ApiErrorDetail } from './errors';
export { tokenStore, type AuthTokens } from './tokenStore';
export { qk, type ListParams } from './queryKeys';
export * from './hooks';
