import { Archive, CircleDot, FileEdit, Info, ShieldAlert, TriangleAlert } from 'lucide-react';

import { Badge } from '@/components/ui';
import type { AlertSeverity, ContentStatus } from '@/types';

/**
 * Domain → visual mappers. Centralizing these guarantees severity/status is
 * always shown with icon + text + color (never color alone), satisfying the
 * accessibility rule in Blueprint §27.
 */

const statusConfig: Record<
  ContentStatus,
  { label: string; variant: 'success' | 'warning' | 'neutral'; icon: typeof CircleDot }
> = {
  published: { label: 'Published', variant: 'success', icon: CircleDot },
  draft: { label: 'Draft', variant: 'warning', icon: FileEdit },
  archived: { label: 'Archived', variant: 'neutral', icon: Archive },
};

export function ContentStatusBadge({ status }: { status: ContentStatus }) {
  const { label, variant, icon: Icon } = statusConfig[status];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {label}
    </Badge>
  );
}

const severityConfig: Record<
  AlertSeverity,
  { label: string; variant: 'info' | 'warning' | 'danger'; icon: typeof Info }
> = {
  info: { label: 'Info', variant: 'info', icon: Info },
  warning: { label: 'Warning', variant: 'warning', icon: TriangleAlert },
  critical: { label: 'Critical', variant: 'danger', icon: ShieldAlert },
};

export function AlertSeverityBadge({ severity }: { severity: AlertSeverity }) {
  const { label, variant, icon: Icon } = severityConfig[severity];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {label}
    </Badge>
  );
}
