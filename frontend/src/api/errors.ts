/**
 * Typed API errors.
 *
 * The backend emits a uniform error envelope
 * `{ success:false, error:{ code, message, details:[{field?,message}] } }`
 * (see docs/INTEGRATION.md). `ApiError` carries that shape plus the HTTP status
 * so UI code can branch on `status`/`code` instead of parsing strings.
 */

/** One field-level error entry from the backend `error.details[]`. */
export interface ApiErrorDetail {
  readonly field?: string | null;
  readonly message: string;
}

/** Machine-readable backend error codes we branch on (open set — others pass through). */
export type ApiErrorCode =
  | 'validation_error'
  | 'bad_request'
  | 'authentication_failed'
  | 'invalid_credentials'
  | 'inactive_user'
  | 'token_invalid'
  | 'permission_denied'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'service_unavailable'
  | 'internal_error'
  | 'network_error'
  | 'timeout'
  | (string & {});

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: readonly ApiErrorDetail[];

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details: readonly ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** 401 — the caller is not (or no longer) authenticated. */
  get isUnauthorized(): boolean {
    return (
      this.status === 401 ||
      this.code === 'token_invalid' ||
      this.code === 'authentication_failed' ||
      this.code === 'inactive_user'
    );
  }

  /** 403 — authenticated but lacking the required permission/role. */
  get isForbidden(): boolean {
    return this.status === 403 || this.code === 'permission_denied';
  }

  get isNotFound(): boolean {
    return this.status === 404 || this.code === 'not_found';
  }

  /** A short, user-facing message suitable for a toast. */
  get userMessage(): string {
    switch (this.code) {
      case 'invalid_credentials':
      case 'authentication_failed':
        return 'Incorrect email or password.';
      case 'permission_denied':
        return "You don't have permission to do that.";
      case 'not_found':
        return 'That item could not be found.';
      case 'rate_limited':
        return 'Too many requests — please slow down and try again.';
      case 'network_error':
        return 'Network error — check your connection and try again.';
      case 'timeout':
        return 'The request timed out. Please try again.';
      case 'service_unavailable':
        return 'The service is temporarily unavailable. Please try again shortly.';
      default:
        return this.message || 'Something went wrong. Please try again.';
    }
  }
}

/** Narrow an unknown thrown value to `ApiError`. */
export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}
