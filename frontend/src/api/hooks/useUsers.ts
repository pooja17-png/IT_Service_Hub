import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/client';
import { toManagedUser } from '@/api/adapters';
import { qk, type ListParams } from '@/api/queryKeys';
import type { WirePage, WireUser } from '@/api/types';
import type { ManagedUser } from '@/types/admin';

/**
 * Admin user-management hooks (Blueprint §24, permission `user:*`). Lists,
 * creates, updates, and deactivates users. The backend is the authority: these
 * calls are permission-gated server-side, so a non-admin token is rejected even
 * if the UI were reached.
 */

export interface UserListResult {
  items: ManagedUser[];
  total: number;
  page: number;
  pageSize: number;
}

export function useUsers(params: ListParams = { pageSize: 100 }) {
  return useQuery({
    queryKey: qk.users.list(params),
    queryFn: async (): Promise<UserListResult> => {
      const page = await api.get<WirePage<WireUser>>('users', { query: params });
      return {
        items: page.items.map(toManagedUser),
        total: page.total,
        page: page.page,
        pageSize: page.page_size,
      };
    },
  });
}

export interface CreateUserInput {
  email: string;
  fullName: string;
  role: 'user' | 'admin';
  /** Temporary password. If omitted a compliant one is generated (demo). */
  password?: string;
}

/** Generate a policy-compliant temp password (≥12 chars, upper+digit+symbol). */
function tempPassword(): string {
  const rand = Math.abs(
    Array.from(crypto.getRandomValues(new Uint32Array(2))).reduce((a, b) => a ^ b, 0),
  );
  return `Temp!${rand.toString(36)}A9`;
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) =>
      api.post<WireUser>('users', {
        body: {
          email: input.email,
          full_name: input.fullName,
          password: input.password ?? tempPassword(),
          role_codes: [input.role],
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users.lists() }),
  });
}

export interface UpdateUserInput {
  id: string;
  fullName?: string;
  status?: 'active' | 'inactive' | 'suspended';
  role?: 'user' | 'admin';
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUserInput) =>
      api.patch<WireUser>(`users/${input.id}`, {
        body: {
          ...(input.fullName ? { full_name: input.fullName } : {}),
          ...(input.status ? { status: input.status } : {}),
          ...(input.role ? { role_codes: [input.role] } : {}),
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users.all }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ message: string }>(`users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users.lists() }),
  });
}
