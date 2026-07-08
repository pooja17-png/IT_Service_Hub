import { Bell, Eye, Monitor, Moon, Palette, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { useTheme } from '@/hooks/useTheme';
import type { ThemePreference } from '@/providers/theme/theme-context';
import { PageContainer, PageHeader } from '@/components/common';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { cn } from '@/lib/utils';

import { usePreferences, type Preferences } from './usePreferences';

/**
 * Settings — the employee's personal preferences: appearance (wired to the real
 * theme provider) plus notification and accessibility toggles persisted locally.
 * Every control here changes real application state, so the screen behaves like
 * a production settings surface rather than a placeholder.
 */

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const TOGGLES: {
  key: keyof Preferences;
  label: string;
  description: string;
  group: 'notifications' | 'accessibility';
}[] = [
  {
    key: 'emailDigest',
    label: 'Weekly email digest',
    description: 'A Monday summary of new articles, videos, and IT news.',
    group: 'notifications',
  },
  {
    key: 'alertNotifications',
    label: 'IT alert notifications',
    description: 'Get notified when a new critical or maintenance alert is posted.',
    group: 'notifications',
  },
  {
    key: 'reducedMotion',
    label: 'Reduce motion',
    description: 'Minimise animations and transitions across the app.',
    group: 'accessibility',
  },
  {
    key: 'compactDensity',
    label: 'Compact density',
    description: 'Tighten spacing to fit more content on screen.',
    group: 'accessibility',
  },
];

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-foreground-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
          checked ? 'bg-primary' : 'bg-border-strong',
        )}
      >
        <span
          className={cn(
            'inline-block size-5 rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}

export function SettingsView() {
  const { preference, setPreference } = useTheme();
  const { preferences, set } = usePreferences();

  const notifications = TOGGLES.filter((t) => t.group === 'notifications');
  const accessibility = TOGGLES.filter((t) => t.group === 'accessibility');

  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        description="Personalise your appearance, notifications, and accessibility."
      />

      <div className="flex flex-col gap-6">
        {/* Appearance */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="size-4 text-foreground-muted" aria-hidden />
              <CardTitle className="text-base">Appearance</CardTitle>
            </div>
            <CardDescription>Choose how IT Service Hub looks for you.</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              role="radiogroup"
              aria-label="Theme preference"
              className="grid grid-cols-3 gap-3"
            >
              {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
                const active = preference === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPreference(value)}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-xl border-2 px-4 py-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
                      active
                        ? 'border-primary bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-200'
                        : 'border-border text-foreground-muted hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    <Icon className="size-5" aria-hidden />
                    {label}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-foreground-muted" aria-hidden />
              <CardTitle className="text-base">Notifications</CardTitle>
            </div>
            <CardDescription>Control what updates you receive.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border pt-0">
            {notifications.map((t) => (
              <ToggleRow
                key={t.key}
                label={t.label}
                description={t.description}
                checked={preferences[t.key]}
                onChange={(v) => set(t.key, v)}
              />
            ))}
          </CardContent>
        </Card>

        {/* Accessibility */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Eye className="size-4 text-foreground-muted" aria-hidden />
              <CardTitle className="text-base">Accessibility</CardTitle>
            </div>
            <CardDescription>Make the app more comfortable to use.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border pt-0">
            {accessibility.map((t) => (
              <ToggleRow
                key={t.key}
                label={t.label}
                description={t.description}
                checked={preferences[t.key]}
                onChange={(v) => set(t.key, v)}
              />
            ))}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
