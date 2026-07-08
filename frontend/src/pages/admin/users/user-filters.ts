import type { AccountStatus, ManagedUser, UserRole } from '@/types';

import { compareBy, type SortState } from '../_shared';

/**
 * Pure filter/sort helpers for User Management — kept out of the view so the
 * logic is testable and the component stays declarative (mirrors the user
 * portal's `kb-filters.ts` convention).
 */

export type UserSortKey = 'name' | 'department' | 'role' | 'status' | 'lastActiveAt' | 'engagementScore';

export interface UserFilterState {
  query: string;
  department: string;
  role: '' | UserRole;
  status: '' | AccountStatus;
  location: string;
}

export const defaultUserFilters: UserFilterState = {
  query: '',
  department: '',
  role: '',
  status: '',
  location: '',
};

export function countActiveUserFilters(f: UserFilterState): number {
  return [f.department, f.role, f.status, f.location].filter(Boolean).length;
}

export function applyUserFilters(
  users: readonly ManagedUser[],
  filters: UserFilterState,
  sort: SortState<UserSortKey>,
): readonly ManagedUser[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = users.filter((u) => {
    if (q && !`${u.name} ${u.email} ${u.jobTitle}`.toLowerCase().includes(q)) return false;
    if (filters.department && u.department !== filters.department) return false;
    if (filters.role && u.role !== filters.role) return false;
    if (filters.status && u.status !== filters.status) return false;
    if (filters.location && u.location !== filters.location) return false;
    return true;
  });

  const get = (u: ManagedUser): string | number => {
    switch (sort.key) {
      case 'name':
        return u.name;
      case 'department':
        return u.department;
      case 'role':
        return u.role;
      case 'status':
        return u.status;
      case 'engagementScore':
        return u.engagementScore;
      case 'lastActiveAt':
        return new Date(u.lastActiveAt).getTime();
    }
  };

  return [...filtered].sort((a, b) => compareBy(a, b, get, sort.direction));
}
