/**
 * Cross-cutting primitive types used throughout the application.
 * Domain-specific types live beside their feature; only truly shared shapes
 * belong here.
 */

/** Unique identifier alias — swap to branded type later without churn. */
export type ID = string;

/** ISO-8601 date-time string (e.g. "2026-07-02T10:00:00Z"). */
export type ISODateString = string;

/** Discriminated result of an async operation, for non-throwing flows. */
export type Result<T, E = Error> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

/** Standard cursor/offset pagination envelope for list responses. */
export interface Paginated<T> {
  readonly items: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

/** UI status shared by data-driven views (drives loading/empty/error states). */
export type LoadState = 'idle' | 'loading' | 'success' | 'empty' | 'error';

/** Utility: make selected keys optional. */
export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/** Utility: make selected keys required. */
export type RequiredBy<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;
