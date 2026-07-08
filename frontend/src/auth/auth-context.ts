import { createContext } from 'react';

import type { UserRole } from '@/types';

/**
 * The authenticated user as the app sees it — a flattening of the backend
 * `/users/me` response (`CurrentUser`). Roles and permissions are the codes the
 * backend enforces on (e.g. `content:manage`), so the UI can gate on the exact
 * same authority the API does.
 */
export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly status: 'active' | 'inactive' | 'suspended';
  readonly isSuperuser: boolean;
  /** Role codes, e.g. ["admin"] or ["user"]. */
  readonly roles: readonly string[];
  /** Permission codes, e.g. ["content:manage", "analytics:read"]. */
  readonly permissions: readonly string[];
  /** Coarse role for portal selection — admin if the admin role/superuser. */
  readonly primaryRole: UserRole;
}

/** Lifecycle status of the auth session. */
export type AuthStatus =
  | 'loading' // bootstrapping: we have a token and are fetching /me
  | 'authenticated'
  | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  /** True while a login request is in flight. */
  isLoggingIn: boolean;
  /** Authenticate; throws `ApiError` on failure so the form can show it. */
  login: (email: string, password: string) => Promise<AuthUser>;
  /** Revoke the session (server + local) and reset to unauthenticated. */
  logout: () => Promise<void>;
  /** True when the user holds the given permission code (superuser ⇒ always). */
  hasPermission: (code: string) => boolean;
  /** True when the user holds the given role code (superuser ⇒ always). */
  hasRole: (code: string) => boolean;
  /** Convenience: is this an admin (admin role or superuser)? */
  isAdmin: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
