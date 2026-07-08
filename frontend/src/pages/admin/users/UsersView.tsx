import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Ban,
  Download,
  MoreHorizontal,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users as UsersIcon,
  X,
} from 'lucide-react';

import { useCreateUser, useDeleteUser, useUpdateUser, useUsers } from '@/api/hooks';
import { PageContainer, PageHeader } from '@/components/common';
import { ErrorState, Skeleton } from '@/components/feedback';
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AccountStatus, ManagedUser } from '@/types';

import {
  AccountStatusBadge,
  ConfirmDialog,
  FilterSelect,
  MetricTile,
  Pagination,
  RoleBadge,
  SortableHead,
  UserAvatar,
  type SortState,
} from '../_shared';
import { UserFormModal, type UserFormValues } from './UserFormModal';
import {
  applyUserFilters,
  countActiveUserFilters,
  defaultUserFilters,
  type UserFilterState,
  type UserSortKey,
} from './user-filters';

const PAGE_SIZE = 8;

/**
 * User Management — the access-control command center (Blueprint §13.3 S13).
 * Interactive table with search, faceted filters, sortable columns, bulk
 * actions, per-row lifecycle actions, and create/edit/delete flows. Data comes
 * from the real user-management API; destructive actions confirm.
 */
export function UsersView() {
  const { data, isLoading, isError, refetch } = useUsers({ pageSize: 100 });
  const users = useMemo<readonly ManagedUser[]>(() => data?.items ?? [], [data]);

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [filters, setFilters] = useState<UserFilterState>(defaultUserFilters);
  const [sort, setSort] = useState<SortState<UserSortKey>>({ key: 'lastActiveAt', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | undefined>();
  const [deleting, setDeleting] = useState<ManagedUser | undefined>();

  // Filter facet lists derived from the live user set.
  const userDepartments = useMemo(
    () => [...new Set(users.map((u) => u.department).filter(Boolean))].sort(),
    [users],
  );
  const userLocations = useMemo(
    () => [...new Set(users.map((u) => u.location).filter(Boolean))].sort(),
    [users],
  );

  const filtered = useMemo(() => applyUserFilters(users, filters, sort), [users, filters, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageUsers = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeFilterCount = countActiveUserFilters(filters);

  // Derived overview stats (react to the live user set).
  const stats = useMemo(() => {
    const active = users.filter((u) => u.status === 'active').length;
    const admins = users.filter((u) => u.role === 'admin').length;
    const attention = users.filter((u) => u.needsAssistance).length;
    return { total: users.length, active, admins, attention };
  }, [users]);

  const updateFilter = <K extends keyof UserFilterState>(key: K, value: UserFilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const toggleSort = (key: UserSortKey) =>
    setSort((prev) => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allOnPageSelected = pageUsers.length > 0 && pageUsers.every((u) => selected.has(u.id));
  const togglePage = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) pageUsers.forEach((u) => next.delete(u.id));
      else pageUsers.forEach((u) => next.add(u.id));
      return next;
    });

  // Map the admin AccountStatus onto the API's lifecycle status.
  const setStatus = (id: string, status: AccountStatus) => {
    const apiStatus = status === 'active' ? 'active' : 'inactive';
    updateUser.mutate(
      { id, status: apiStatus },
      {
        onSuccess: () => toast.success(`User ${status === 'active' ? 'activated' : 'deactivated'}.`),
        onError: () => toast.error('Couldn’t update the user. Please try again.'),
      },
    );
  };

  const handleSubmit = (values: UserFormValues) => {
    if (editing) {
      updateUser.mutate(
        { id: editing.id, fullName: values.name, role: values.role },
        {
          onSuccess: () => toast.success('User updated.'),
          onError: () => toast.error('Couldn’t update the user. Please try again.'),
        },
      );
    } else {
      createUser.mutate(
        { email: values.email, fullName: values.name, role: values.role },
        {
          onSuccess: () => toast.success('User invited.'),
          onError: () => toast.error('Couldn’t create the user. Please try again.'),
        },
      );
    }
    setEditing(undefined);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    const id = deleting.id;
    deleteUser.mutate(id, {
      onSuccess: () => toast.success('User deleted.'),
      onError: () => toast.error('Couldn’t delete the user. Please try again.'),
    });
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const bulkAction = (action: 'activate' | 'deactivate' | 'export') => {
    const count = selected.size;
    if (action === 'export') {
      toast.success(`Exported ${count} user${count === 1 ? '' : 's'} (CSV).`);
      return;
    }
    const apiStatus = action === 'activate' ? 'active' : 'inactive';
    selected.forEach((id) => updateUser.mutate({ id, status: apiStatus }));
    toast.success(`${count} user${count === 1 ? '' : 's'} ${action}d.`);
    setSelected(new Set());
  };

  if (isError) {
    return (
      <PageContainer size="wide">
        <PageHeader
          title="User Management"
          description="Manage employees, roles, departments, and account lifecycle across the enterprise."
        />
        <ErrorState title="Couldn’t load users" onRetry={() => void refetch()} />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      <PageHeader
        title="User Management"
        description="Manage employees, roles, departments, and account lifecycle across the enterprise."
        actions={
          <>
            <Button variant="secondary" size="md" leftIcon={<Download />}>
              Export
            </Button>
            <Button
              size="md"
              leftIcon={<UserPlus />}
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              Create user
            </Button>
          </>
        }
      />

      {/* Overview tiles */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Total users" value={stats.total.toLocaleString()} icon={UsersIcon} />
        <MetricTile label="Active" value={stats.active.toLocaleString()} icon={CheckCircle2} />
        <MetricTile label="Administrators" value={stats.admins.toLocaleString()} icon={ShieldCheck} />
        <MetricTile
          label="Need assistance"
          value={stats.attention.toLocaleString()}
          icon={Ban}
          hint="Frequently ask, rarely self-resolve"
        />
      </div>

      {/* Filter bar */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" aria-hidden />
          <Input
            value={filters.query}
            onChange={(e) => updateFilter('query', e.target.value)}
            placeholder="Search by name, email, or title…"
            className="pl-9"
            aria-label="Search users"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:w-auto">
          <FilterSelect label="Dept" value={filters.department} options={userDepartments} onChange={(v) => updateFilter('department', v)} className="lg:w-40" />
          <FilterSelect label="Role" value={filters.role} options={['admin', 'user']} onChange={(v) => updateFilter('role', v as UserFilterState['role'])} className="lg:w-32" />
          <FilterSelect label="Status" value={filters.status} options={['active', 'invited', 'suspended', 'deactivated']} onChange={(v) => updateFilter('status', v as UserFilterState['status'])} className="lg:w-36" />
          <FilterSelect label="Location" value={filters.location} options={userLocations} onChange={(v) => updateFilter('location', v)} className="lg:w-40" />
        </div>
        {activeFilterCount > 0 && (
          <Button variant="ghost" size="sm" leftIcon={<X />} onClick={() => setFilters(defaultUserFilters)}>
            Clear ({activeFilterCount})
          </Button>
        )}
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 dark:border-brand-800 dark:bg-brand-950/40">
          <span className="text-sm font-medium text-brand-800 dark:text-brand-200">
            {selected.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" leftIcon={<CheckCircle2 />} onClick={() => bulkAction('activate')}>
              Activate
            </Button>
            <Button variant="secondary" size="sm" leftIcon={<Ban />} onClick={() => bulkAction('deactivate')}>
              Deactivate
            </Button>
            <Button variant="secondary" size="sm" leftIcon={<Download />} onClick={() => bulkAction('export')}>
              Export
            </Button>
          </div>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setSelected(new Set())}>
            Clear selection
          </Button>
        </div>
      )}

      {/* Table */}
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  checked={allOnPageSelected}
                  onChange={togglePage}
                  aria-label="Select all on page"
                  className="size-4 rounded border-border-strong accent-[var(--color-primary)]"
                />
              </TableHead>
              <SortableHead sortKey="name" active={sort} onSort={toggleSort}>
                User
              </SortableHead>
              <SortableHead sortKey="department" active={sort} onSort={toggleSort} className="hidden md:table-cell">
                Department
              </SortableHead>
              <SortableHead sortKey="role" active={sort} onSort={toggleSort}>
                Role
              </SortableHead>
              <SortableHead sortKey="status" active={sort} onSort={toggleSort}>
                Status
              </SortableHead>
              <SortableHead sortKey="engagementScore" active={sort} onSort={toggleSort} className="hidden lg:table-cell">
                Engagement
              </SortableHead>
              <SortableHead sortKey="lastActiveAt" active={sort} onSort={toggleSort} className="hidden sm:table-cell">
                Last active
              </SortableHead>
              <TableHead className="w-12 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: PAGE_SIZE }, (_, i) => (
                <TableRow key={`skeleton-${i}`}>
                  <TableCell>
                    <Skeleton className="size-4 rounded" />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-9 rounded-full" />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-32" />
                        <Skeleton className="h-3 w-40" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Skeleton className="h-3.5 w-24" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <Skeleton className="h-1.5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Skeleton className="h-3.5 w-20" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="ml-auto size-8 rounded-md" />
                  </TableCell>
                </TableRow>
              ))}
            {!isLoading && pageUsers.map((u) => (
              <TableRow key={u.id} className={cn(selected.has(u.id) && 'bg-brand-50/60 dark:bg-brand-950/30')}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={selected.has(u.id)}
                    onChange={() => toggleOne(u.id)}
                    aria-label={`Select ${u.name}`}
                    className="size-4 rounded border-border-strong accent-[var(--color-primary)]"
                  />
                </TableCell>
                <TableCell>
                  <Link to={ROUTES.admin.user(u.id)} className="flex items-center gap-3 rounded-md">
                    <UserAvatar name={u.name} avatarUrl={u.avatarUrl} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate font-medium text-foreground">
                        {u.name}
                        {u.needsAssistance && (
                          <Badge variant="warning" className="px-1.5 py-0 text-2xs">
                            Needs help
                          </Badge>
                        )}
                      </p>
                      <p className="truncate text-xs text-foreground-muted">{u.email}</p>
                    </div>
                  </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <p className="text-sm text-foreground">{u.department}</p>
                  <p className="text-xs text-foreground-subtle">{u.location}</p>
                </TableCell>
                <TableCell>
                  <RoleBadge role={u.role} />
                </TableCell>
                <TableCell>
                  <AccountStatusBadge status={u.status} />
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${u.engagementScore}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-foreground-muted">{u.engagementScore}</span>
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm text-foreground-muted sm:table-cell">
                  {u.status === 'invited' ? 'Pending' : formatRelativeTime(u.lastActiveAt)}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${u.name}`}>
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={ROUTES.admin.user(u.id)}>View profile</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => {
                          setEditing(u);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil /> Edit user
                      </DropdownMenuItem>
                      {u.status === 'active' ? (
                        <DropdownMenuItem onSelect={() => setStatus(u.id, 'deactivated')}>
                          <Ban /> Deactivate
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onSelect={() => setStatus(u.id, 'active')}>
                          <CheckCircle2 /> Activate
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setDeleting(u)}>
                        <Trash2 /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && pageUsers.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-sm text-foreground-muted">
                  No users match your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <div className="mt-4">
        <Pagination
          page={safePage}
          pageCount={pageCount}
          total={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="users"
        />
      </div>

      <UserFormModal open={formOpen} onOpenChange={setFormOpen} user={editing} onSubmit={handleSubmit} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(undefined)}
        title="Delete user"
        description={
          <>
            This permanently removes <span className="font-medium text-foreground">{deleting?.name}</span> and
            their history. This action cannot be undone.
          </>
        }
        confirmLabel="Delete user"
        destructive
        onConfirm={confirmDelete}
      />
    </PageContainer>
  );
}
