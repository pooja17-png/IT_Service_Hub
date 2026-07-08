import { useContext } from 'react';

import { AuthContext, type AuthContextValue } from './auth-context';

/**
 * Access the authenticated session. Throws if used outside `<AuthProvider>` so
 * misuse fails loudly in development rather than silently returning null.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within <AuthProvider>.');
  }
  return ctx;
}
