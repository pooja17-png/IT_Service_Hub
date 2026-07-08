import type { LucideIcon } from 'lucide-react';

/**
 * Navigation model — describes sidebar/nav items declaratively so the shell
 * renders from data (Blueprint §12). Icons are components, not strings.
 */
export interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: LucideIcon;
  /** Optional badge, e.g. a live alert count. */
  readonly badge?: number;
}

export interface NavSection {
  readonly heading?: string;
  readonly items: readonly NavItem[];
}

export interface BreadcrumbItem {
  readonly label: string;
  /** Absent on the current (last) crumb. */
  readonly path?: string;
}
