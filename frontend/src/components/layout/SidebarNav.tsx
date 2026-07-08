import { NavLink } from 'react-router-dom';

import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { NavSection } from '@/types';

interface SidebarNavProps {
  sections: readonly NavSection[];
  /** Collapsed rail mode (desktop) shows icons only. */
  collapsed?: boolean;
  /** Called after navigating — used to close the mobile drawer. */
  onNavigate?: () => void;
}

/**
 * SidebarNav — the shared, data-driven navigation list rendered inside both
 * the desktop sidebar and the mobile drawer. Uses NavLink so the active route
 * styling is automatic (Blueprint §12: active state, section grouping).
 */
export function SidebarNav({ sections, collapsed = false, onNavigate }: SidebarNavProps) {
  return (
    <nav className="flex flex-col gap-6" aria-label="Primary">
      {sections.map((section, sectionIndex) => (
        <div key={section.heading ?? `section-${sectionIndex}`} className="flex flex-col gap-1">
          {section.heading && !collapsed && (
            <h2 className="px-3 pb-1 text-2xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {section.heading}
            </h2>
          )}
          {section.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    collapsed && 'justify-center',
                    isActive
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-200'
                      : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                        aria-hidden
                      />
                    )}
                    <Icon className="size-[1.15rem] shrink-0" aria-hidden />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {!collapsed && item.badge !== undefined && item.badge > 0 && (
                      <Badge variant="brand" className="ml-auto">
                        {item.badge}
                      </Badge>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
