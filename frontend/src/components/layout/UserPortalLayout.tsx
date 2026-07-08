import { authUserToProfile, useAuth } from '@/auth';
import { userNavigation } from '@/config/navigation';

import { PortalShell } from './PortalShell';

/**
 * UserPortalLayout — mounts the shell for the `/app` routes with the user
 * navigation and the authenticated user. This layout renders only inside
 * <ProtectedRoute>, so a user is always present.
 */
export function UserPortalLayout() {
  const { user } = useAuth();
  return <PortalShell portal="user" sections={userNavigation} user={authUserToProfile(user!)} />;
}
