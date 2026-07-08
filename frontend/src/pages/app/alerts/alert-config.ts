import {
  AlertTriangle,
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  type LucideIcon,
  Loader,
  Megaphone,
  OctagonAlert,
  Search,
  TriangleAlert,
  Wrench,
} from 'lucide-react';

import type { AlertKind, AlertStatus, ServiceHealth } from '@/types';

/**
 * Domain → visual config for the IT Alerts module. Centralizing these mirrors
 * the shared `StatusBadge` pattern exactly so operational status, alert kind,
 * and service health are ALWAYS shown with icon + label (never color alone),
 * satisfying the accessibility rule in Blueprint §27. Kept as a pure (non-JSX)
 * module; the badge/indicator components in `components/AlertBadges` consume it.
 */

export type AlertBadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/* ------------------------------ Alert status ----------------------------- */

/** status → { label, variant, icon } for the operational-lifecycle pill. */
export const alertStatusMeta: Record<
  AlertStatus,
  { label: string; variant: AlertBadgeVariant; icon: LucideIcon }
> = {
  investigating: { label: 'Investigating', variant: 'warning', icon: Search },
  identified: { label: 'Identified', variant: 'warning', icon: TriangleAlert },
  monitoring: { label: 'Monitoring', variant: 'info', icon: Search },
  resolved: { label: 'Resolved', variant: 'success', icon: CheckCircle2 },
  scheduled: { label: 'Scheduled', variant: 'info', icon: CalendarClock },
  'in-progress': { label: 'In progress', variant: 'info', icon: Loader },
  completed: { label: 'Completed', variant: 'success', icon: CheckCircle2 },
  planned: { label: 'Planned', variant: 'neutral', icon: CalendarClock },
};

/* ------------------------------- Alert kind ------------------------------ */

/** kind → { label, icon } for section headers / lane labels. */
export const alertKindMeta: Record<AlertKind, { label: string; icon: LucideIcon }> = {
  incident: { label: 'Critical alert', icon: AlertTriangle },
  maintenance: { label: 'Planned maintenance', icon: Wrench },
  change: { label: 'Upcoming change', icon: ArrowRightLeft },
  announcement: { label: 'Announcement', icon: Megaphone },
};

/* ----------------------------- Service health ---------------------------- */

/**
 * health → { label, variant, icon, dotClass }. The colored dot ALWAYS travels
 * with the label so health is never conveyed by color alone (§27).
 */
export const serviceHealthMeta: Record<
  ServiceHealth,
  { label: string; variant: AlertBadgeVariant; icon: LucideIcon; dotClass: string }
> = {
  operational: {
    label: 'Operational',
    variant: 'success',
    icon: CheckCircle2,
    dotClass: 'bg-success',
  },
  degraded: {
    label: 'Degraded',
    variant: 'warning',
    icon: TriangleAlert,
    dotClass: 'bg-warning',
  },
  outage: {
    label: 'Outage',
    variant: 'danger',
    icon: OctagonAlert,
    dotClass: 'bg-danger',
  },
  maintenance: {
    label: 'Maintenance',
    variant: 'info',
    icon: Wrench,
    dotClass: 'bg-info',
  },
};
