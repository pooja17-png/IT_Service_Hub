import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api } from '@/api/client';
import { setSessionExpiredHandler } from '@/api/client';
import { tokenStore } from '@/api/tokenStore';
import type { WireCurrentUser } from '@/api/types';
import type { UserRole } from '@/types';

import { AuthContext, type AuthStatus, type AuthUser } from './auth-context';

/** Map the backend `/users/me` payload to the app's `AuthUser`. */
function toAuthUser(w: WireCurrentUser): AuthUser {
  const isAdmin = w.is_superuser || w.roles.includes('admin');
  const primaryRole: UserRole = isAdmin ? 'admin' : 'user';
  return {
    id: w.id,
    email: w.email,
    fullName: w.full_name,
    status: w.status,
    isSuperuser: w.is_superuser,
    roles: w.roles,
    permissions: w.permissions,
    primaryRole,
  };
}

/**
 * AuthProvider — owns the authenticated session.
 *
 * On mount it bootstraps: if a token is present it fetches `/users/me` to
 * rehydrate the user (so a refresh keeps you signed in), otherwise it settles
 * `unauthenticated`. It exposes `login`/`logout` and the permission/role checks
 * the rest of the app gates on. When the API client reports the session is
 * unrecoverable (refresh failed), we clear state so the router bounces to login.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(
    tokenStore.hasSession() ? 'loading' : 'unauthenticated',
  );
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const fetchMe = useCallback(async (): Promise<AuthUser> => {
    const me = await api.get<WireCurrentUser>('users/me');
    const authUser = toAuthUser(me);
    setUser(authUser);
    setStatus('authenticated');
    return authUser;
  }, []);

  // Bootstrap from a persisted token on first mount.
  useEffect(() => {
    let cancelled = false;
    if (!tokenStore.hasSession()) {
      setStatus('unauthenticated');
      return;
    }
    void (async () => {
      try {
        await fetchMe();
      } catch {
        if (cancelled) return;
        tokenStore.clear();
        setUser(null);
        setStatus('unauthenticated');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchMe]);

  // When the client can't recover the session, drop to unauthenticated.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setStatus('unauthenticated');
      queryClient.clear();
    });
    return () => setSessionExpiredHandler(null);
  }, [queryClient]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      setIsLoggingIn(true);
      try {
        const tokens = await api.auth.login(email, password);
        tokenStore.set(tokens);
        const authUser = await fetchMe();
        return authUser;
      } finally {
        setIsLoggingIn(false);
      }
    },
    [fetchMe],
  );

  const logout = useCallback(async (): Promise<void> => {
    await api.auth.logout();
    tokenStore.clear();
    setUser(null);
    setStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient]);

  const hasPermission = useCallback(
    (code: string): boolean =>
      !!user && (user.isSuperuser || user.permissions.includes(code)),
    [user],
  );

  const hasRole = useCallback(
    (code: string): boolean =>
      !!user && (user.isSuperuser || user.roles.includes(code)),
    [user],
  );

  const value = useMemo(
    () => ({
      status,
      user,
      isLoggingIn,
      login,
      logout,
      hasPermission,
      hasRole,
      isAdmin: !!user && (user.isSuperuser || user.roles.includes('admin')),
    }),
    [status, user, isLoggingIn, login, logout, hasPermission, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
