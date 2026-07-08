import type { UserProfile } from '@/types';

import type { AuthUser } from './auth-context';

/**
 * Map the authenticated `AuthUser` to the `UserProfile` shape the shell/UserMenu
 * render. The backend identity carries name/email/role; department and job title
 * are enterprise-directory fields a later SSO/HR integration would populate, so
 * we surface sensible role-based defaults until then.
 */
export function authUserToProfile(user: AuthUser): UserProfile {
  const isAdmin = user.primaryRole === 'admin';
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.primaryRole,
    department: 'IT',
    jobTitle: isAdmin ? 'IT Administrator' : 'Employee',
  };
}
