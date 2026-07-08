import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react';

import { Logo } from '@/components/common';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { NavSection } from '@/types';

import { SidebarNav } from './SidebarNav';
import type { PortalKind } from './portal';

interface SidebarProps {
  sections: readonly NavSection[];
  portal: PortalKind;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

/**
 * Sidebar — the persistent desktop primary navigation (Blueprint §12.1).
 * Collapsible to an icon rail. When rendering the admin portal it shows a
 * distinct context badge so admins always know which shell they're in
 * (Blueprint §12.3 "Admin and User shells are visually distinct").
 */
export function Sidebar({ sections, portal, collapsed, onToggleCollapse }: SidebarProps) {
  const isAdmin = portal === 'admin';

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[4.5rem]' : 'w-64',
      )}
    >
      <div className={cn('flex h-16 items-center border-b border-border px-4', collapsed && 'justify-center px-0')}>
        <Logo markOnly={collapsed} />
      </div>

      {isAdmin && (
        <div className={cn('px-3 pt-3', collapsed && 'px-2')}>
          <div
            className={cn(
              'flex items-center gap-2 rounded-lg border border-accent-200 bg-accent-50 px-3 py-2 text-xs font-semibold text-accent-700 dark:border-accent-800 dark:bg-accent-900/30 dark:text-accent-200',
              collapsed && 'justify-center px-0',
            )}
          >
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            {!collapsed && <span>Admin Portal</span>}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav sections={sections} collapsed={collapsed} />
      </div>

      <div className="border-t border-border p-3">
        <Button
          variant="ghost"
          size={collapsed ? 'icon' : 'sm'}
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn(!collapsed && 'w-full justify-start')}
          leftIcon={collapsed ? undefined : <PanelLeftClose />}
        >
          {collapsed ? <PanelLeftOpen /> : 'Collapse'}
        </Button>
      </div>
    </aside>
  );
}
