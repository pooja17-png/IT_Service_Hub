import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { LoadingScreen } from '@/components/feedback';
import { ROUTES } from '@/constants/routes';

import { useAuth } from './useAuth';

/**
 * Route guards (Blueprint §9 auth + §12.2 routing).
 *
 * `ProtectedRoute` — gate any authenticated area. While the session is
 * bootstrapping (token present, `/me` in flight) it shows the branded loading
 * screen; unauthenticated users are redirected to login with a `from` location
 * so we can return them after sign-in.
 *
 * `RoleRoute` — additionally require a role code (used for the admin portal). A
 * signed-in user without the role is sent to their own portal rather than shown
 * a raw 403 (they *are* authenticated, just not authorized here).
 */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingScreen label="Restoring your session" />;
  if (status === 'unauthenticated') {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />;
  }
  return <Outlet />;
}

/** Guard a subtree behind a specific role code (e.g. "admin"). */
export function RoleRoute({ role }: { role: string }) {
  const { status, hasRole } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingScreen label="Restoring your session" />;
  if (status === 'unauthenticated') {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />;
  }
  if (!hasRole(role)) {
    // Authenticated but not authorized for this portal → send to user portal.
    return <Navigate to={ROUTES.app.dashboard} replace />;
  }
  return <Outlet />;
}
