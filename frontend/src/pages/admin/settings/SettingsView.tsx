import { useState } from 'react';
import { Bell, Bot, Building2, FolderTree, Palette, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { PageContainer, PageHeader } from '@/components/common';
import { cn } from '@/lib/utils';

import {
  AIConfigSettings,
  BrandingSettings,
  CategorySettings,
  NotificationSettings,
  OrganizationSettings,
  RoleManagementSettings,
} from './sections';

type SettingsTab = 'organization' | 'branding' | 'notifications' | 'roles' | 'ai' | 'categories';

const tabs: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: 'organization', label: 'Organization', icon: Building2 },
  { id: 'branding', label: 'Branding', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'roles', label: 'Role Management', icon: Users },
  { id: 'ai', label: 'AI Configuration', icon: Bot },
  { id: 'categories', label: 'Categories', icon: FolderTree },
];

/**
 * Settings — the platform configuration hub (Blueprint §13.3 / §7). A left
 * vertical nav (horizontal-scroll pills on mobile) switches between the six
 * configuration panels. All panels are UI-only in this sprint.
 */
export function SettingsView() {
  const [tab, setTab] = useState<SettingsTab>('organization');

  return (
    <PageContainer size="wide">
      <PageHeader title="Settings" description="Configure the organisation, branding, roles, AI, and content taxonomy." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[15rem_1fr]">
        {/* Vertical nav */}
        <nav aria-label="Settings sections" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {tabs.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <li key={id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setTab(id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-200'
                        : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className="whitespace-nowrap">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Panel */}
        <div className="min-w-0">
          {tab === 'organization' && <OrganizationSettings />}
          {tab === 'branding' && <BrandingSettings />}
          {tab === 'notifications' && <NotificationSettings />}
          {tab === 'roles' && <RoleManagementSettings />}
          {tab === 'ai' && <AIConfigSettings />}
          {tab === 'categories' && <CategorySettings />}
        </div>
      </div>
    </PageContainer>
  );
}
