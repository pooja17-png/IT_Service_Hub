import { CircleDot, CircleSlash, MailPlus, PauseCircle, ShieldCheck, User } from 'lucide-react';

import { Badge } from '@/components/ui';
import type { AccountStatus, UserRole } from '@/types';

/**
 * Admin-specific status/role pills, mirroring the corpus `StatusBadge` pattern:
 * meaning is always icon + text + color, never color alone (Blueprint §27).
 */

const accountConfig: Record<
  AccountStatus,
  { label: string; variant: 'success' | 'info' | 'warning' | 'neutral'; icon: typeof CircleDot }
> = {
  active: { label: 'Active', variant: 'success', icon: CircleDot },
  invited: { label: 'Invited', variant: 'info', icon: MailPlus },
  suspended: { label: 'Suspended', variant: 'warning', icon: PauseCircle },
  deactivated: { label: 'Deactivated', variant: 'neutral', icon: CircleSlash },
};

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const { label, variant, icon: Icon } = accountConfig[status];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {label}
    </Badge>
  );
}

const roleConfig: Record<UserRole, { label: string; variant: 'brand' | 'neutral'; icon: typeof User }> = {
  admin: { label: 'Admin', variant: 'brand', icon: ShieldCheck },
  user: { label: 'User', variant: 'neutral', icon: User },
};

export function RoleBadge({ role }: { role: UserRole }) {
  const { label, variant, icon: Icon } = roleConfig[role];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {label}
    </Badge>
  );
}
