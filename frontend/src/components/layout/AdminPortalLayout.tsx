import { authUserToProfile, useAuth } from '@/auth';
import { adminNavigation } from '@/config/navigation';

import { PortalShell } from './PortalShell';

/**
 * AdminPortalLayout — mounts the shell for the `/admin` routes with the admin
 * navigation, admin context styling, and the authenticated admin user. This
 * layout renders only inside <RoleRoute role="admin">, so an admin user is
 * always present. Server-side role enforcement is applied by the API too.
 */
export function AdminPortalLayout() {
  const { user } = useAuth();
  return <PortalShell portal="admin" sections={adminNavigation} user={authUserToProfile(user!)} />;
}
