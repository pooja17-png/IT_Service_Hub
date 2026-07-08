import type { UserProfile } from '@/types';

/**
 * Mock identities. Foundation sprint has no auth; features render against
 * these until the backend/SSO lands (Blueprint roadmap). Personas mirror §6.
 */
export const mockCurrentUser: UserProfile = {
  id: 'usr_001',
  name: 'Priya Sharma',
  email: 'priya.sharma@enterprise.example',
  role: 'user',
  department: 'Marketing',
  jobTitle: 'Campaign Manager',
};

export const mockAdminUser: UserProfile = {
  id: 'usr_admin_001',
  name: 'Maria Alvarez',
  email: 'maria.alvarez@enterprise.example',
  role: 'admin',
  department: 'IT Operations',
  jobTitle: 'Knowledge Lead',
};

export const mockUsers: readonly UserProfile[] = [
  mockCurrentUser,
  mockAdminUser,
  {
    id: 'usr_002',
    name: 'David Chen',
    email: 'david.chen@enterprise.example',
    role: 'user',
    department: 'Engineering',
    jobTitle: 'Staff Engineer',
  },
  {
    id: 'usr_003',
    name: 'Sam Okoro',
    email: 'sam.okoro@enterprise.example',
    role: 'admin',
    department: 'IT Leadership',
    jobTitle: 'IT Manager',
  },
];
