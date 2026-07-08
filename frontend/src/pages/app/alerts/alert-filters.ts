import type { AlertSeverity, ID, ITAlert } from '@/types';

/**
 * Pure filtering/sorting logic for the IT Alerts notification center (Blueprint
 * §16 search workflow, mocked). Framework-free and side-effect-free so the page
 * just declares state and calls `applyAlertFilters`. Real hybrid search /
 * streaming status replaces this later without changing the component contract.
 */

/** Priority (severity) filter — `any` plus each severity level. */
export type AlertPriorityFilter = 'any' | 'info' | 'warning' | 'critical';

/** Type (kind) filter — `all` plus each alert lane. */
export type AlertKindFilter = 'all' | 'incident' | 'maintenance' | 'change' | 'announcement';

/** Freshness buckets compared against `activeFrom`. */
export type AlertDateFilter = 'any' | 'week' | 'month' | 'quarter';

/** Sort options for the results list. */
export type AlertSort = 'recent' | 'priority';

export interface AlertFilterState {
  readonly query: string;
  readonly category: string | null;
  readonly priority: AlertPriorityFilter;
  readonly kind: AlertKindFilter;
  readonly date: AlertDateFilter;
  readonly bookmarkedOnly: boolean;
  readonly sort: AlertSort;
}

export const defaultAlertFilters: AlertFilterState = {
  query: '',
  category: null,
  priority: 'any',
  kind: 'all',
  date: 'any',
  bookmarkedOnly: false,
  sort: 'recent',
};

export const priorityOptions: readonly { value: AlertPriorityFilter; label: string }[] = [
  { value: 'any', label: 'Any priority' },
  { value: 'critical', label: 'Critical' },
  { value: 'warning', label: 'Warning' },
  { value: 'info', label: 'Info' },
];

export const kindOptions: readonly { value: AlertKindFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'incident', label: 'Incidents' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'change', label: 'Changes' },
  { value: 'announcement', label: 'Announcements' },
];

export const dateOptions: readonly { value: AlertDateFilter; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: 'week', label: 'Past week' },
  { value: 'month', label: 'Past month' },
  { value: 'quarter', label: 'Past 3 months' },
];

export const sortOptions: readonly { value: AlertSort; label: string }[] = [
  { value: 'recent', label: 'Most recent' },
  { value: 'priority', label: 'By priority' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Severity ordering — critical is most urgent so it ranks first. */
const severityRank: Record<AlertSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

function matchesDate(alert: ITAlert, filter: AlertDateFilter, now: number): boolean {
  if (filter === 'any') return true;
  const ageDays = (now - new Date(alert.activeFrom).getTime()) / DAY_MS;
  const windows: Record<Exclude<AlertDateFilter, 'any'>, number> = {
    week: 7,
    month: 31,
    quarter: 93,
  };
  // Absolute age so future-dated (scheduled) alerts inside the window still show.
  return Math.abs(ageDays) <= windows[filter];
}

/** Lightweight relevance score for a query (mock stand-in for hybrid search). */
function scoreQuery(alert: ITAlert, terms: readonly string[]): number {
  if (terms.length === 0) return 0;
  const haystackTitle = alert.title.toLowerCase();
  const haystackBody = `${alert.summary} ${alert.category} ${alert.affectedSystems.join(
    ' ',
  )} ${alert.tags.join(' ')}`.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (haystackTitle.includes(term)) score += 3;
    if (haystackBody.includes(term)) score += 1;
  }
  return score;
}

export interface ApplyAlertFiltersArgs {
  readonly alerts: readonly ITAlert[];
  readonly filters: AlertFilterState;
  readonly bookmarkIds: ReadonlySet<ID>;
  /** Injected for pure, testable time math. Defaults to now. */
  readonly now?: number;
}

/**
 * Apply the active query + filters + sort, returning the matching alerts.
 * `priority` sort orders critical > warning > info then recent; `recent` sorts
 * by `activeFrom` descending.
 */
export function applyAlertFilters({
  alerts,
  filters,
  bookmarkIds,
  now = Date.now(),
}: ApplyAlertFiltersArgs): readonly ITAlert[] {
  const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const filtered = alerts.filter((alert) => {
    if (filters.category && alert.category !== filters.category) return false;
    if (filters.priority !== 'any' && alert.severity !== filters.priority) return false;
    if (filters.kind !== 'all' && alert.kind !== filters.kind) return false;
    if (filters.bookmarkedOnly && !bookmarkIds.has(alert.id)) return false;
    if (!matchesDate(alert, filters.date, now)) return false;
    if (terms.length > 0 && scoreQuery(alert, terms) === 0) return false;
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    // A query always takes relevance precedence, regardless of the sort mode.
    if (terms.length > 0) {
      const diff = scoreQuery(b, terms) - scoreQuery(a, terms);
      if (diff !== 0) return diff;
    }
    switch (filters.sort) {
      case 'priority': {
        const rank = severityRank[a.severity] - severityRank[b.severity];
        if (rank !== 0) return rank;
        return new Date(b.activeFrom).getTime() - new Date(a.activeFrom).getTime();
      }
      case 'recent':
      default:
        return new Date(b.activeFrom).getTime() - new Date(a.activeFrom).getTime();
    }
  });

  return sorted;
}

/** Count how many filters are active beyond the base query (for a badge). */
export function countActiveAlertFilters(filters: AlertFilterState): number {
  let n = 0;
  if (filters.category) n += 1;
  if (filters.priority !== 'any') n += 1;
  if (filters.kind !== 'all') n += 1;
  if (filters.date !== 'any') n += 1;
  if (filters.bookmarkedOnly) n += 1;
  return n;
}
