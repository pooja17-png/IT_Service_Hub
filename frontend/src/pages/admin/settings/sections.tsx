import { Check, Lock, Palette, ShieldCheck, Users } from 'lucide-react';

import { Badge, Button, Card, CardContent, CardHeader, CardTitle, FormField, Input, Separator, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  alertCategorySettings,
  knowledgeCategorySettings,
  newsletterCategorySettings,
  roleDefinitions,
  videoCategorySettings,
} from '@/mocks';

import { CategoryManager } from './CategoryManager';
import { SettingRow, Toggle } from './SettingsPrimitives';

/**
 * Settings sections (Blueprint §13.3 / §7). Each is a self-contained panel
 * rendered under the settings tabs. Forms are presentational (UI-only) with the
 * app's Input/Textarea/FormField primitives; "Save" is optimistic.
 */

export function OrganizationSettings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Organization name" renderControl={(p) => <Input {...p} defaultValue="Acme Enterprise" />} />
          <FormField label="Support email" renderControl={(p) => <Input {...p} type="email" defaultValue="it-support@acme.example" />} />
          <FormField label="Primary domain" renderControl={(p) => <Input {...p} defaultValue="acme.example" />} />
          <FormField label="Default timezone" renderControl={(p) => <Input {...p} defaultValue="UTC" />} />
        </div>
        <FormField
          label="Mission statement"
          hint="Shown on the internal landing page."
          renderControl={(p) => (
            <Textarea {...p} rows={3} defaultValue="Empower every employee to resolve IT needs instantly and confidently." />
          )}
        />
        <div className="flex justify-end">
          <Button>Save changes</Button>
        </div>
      </CardContent>
    </Card>
  );
}

const brandSwatches = ['#3949ab', '#5c6bc0', '#1e88e5', '#00897b', '#8e24aa', '#e53935'];

export function BrandingSettings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="size-4 text-foreground-muted" aria-hidden /> Branding
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Logo</p>
          <div className="flex items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-xl bg-brand-gradient text-2xl font-bold text-white">A</div>
            <Button variant="secondary">Upload logo</Button>
          </div>
        </div>
        <Separator />
        <div>
          <p className="mb-3 text-sm font-medium text-foreground">Primary color</p>
          <div className="flex flex-wrap gap-3">
            {brandSwatches.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-label={`Select color ${c}`}
                className={cn(
                  'relative size-10 rounded-full ring-2 ring-offset-2 ring-offset-surface transition-transform hover:scale-105',
                  i === 0 ? 'ring-primary' : 'ring-transparent',
                )}
                style={{ backgroundColor: c }}
              >
                {i === 0 && <Check className="absolute inset-0 m-auto size-5 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end">
          <Button>Save branding</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function NotificationSettings() {
  const prefs: { label: string; description: string; on: boolean }[] = [
    { label: 'Critical IT alerts', description: 'Notify admins the moment a critical alert is published.', on: true },
    { label: 'Weekly analytics digest', description: 'A Monday summary of adoption and deflection.', on: true },
    { label: 'New knowledge gap detected', description: 'Alert when the AI surfaces a significant gap.', on: true },
    { label: 'Low-helpfulness content', description: 'Flag when an article dips below 60% helpfulness.', on: false },
    { label: 'New user invitations', description: 'Confirmation when a user is invited.', on: false },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification preferences</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border">
        {prefs.map((p) => (
          <SettingRow key={p.label} label={p.label} description={p.description} control={<Toggle defaultChecked={p.on} label={p.label} />} />
        ))}
      </CardContent>
    </Card>
  );
}

export function RoleManagementSettings() {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Users className="size-4 text-foreground-muted" aria-hidden /> Role management
        </CardTitle>
        <Button variant="secondary" size="sm">
          New role
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {roleDefinitions.map((role) => (
          <div key={role.id} className="rounded-xl border border-border p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 font-semibold text-foreground">
                  {role.name}
                  {role.system && (
                    <span className="inline-flex items-center gap-1 text-2xs font-normal text-foreground-subtle">
                      <Lock className="size-3" aria-hidden /> System
                    </span>
                  )}
                </p>
                <p className="text-sm text-foreground-muted">{role.description}</p>
              </div>
              <Badge variant="neutral" className="shrink-0">
                {role.members.toLocaleString()} members
              </Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {role.permissions.map((perm) => (
                <span key={perm} className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-2xs text-foreground-muted">
                  <ShieldCheck className="size-3" aria-hidden />
                  {perm}
                </span>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function AIConfigSettings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>AI configuration</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <SettingRow
          label="Grounded answers only"
          description="Restrict the assistant to published enterprise content (recommended)."
          control={<Toggle defaultChecked label="Grounded answers only" />}
        />
        <Separator />
        <SettingRow
          label="Require citations"
          description="Every answer must cite its sources."
          control={<Toggle defaultChecked label="Require citations" />}
        />
        <Separator />
        <SettingRow
          label="Honest fallback"
          description="Admit uncertainty and offer escalation on low confidence."
          control={<Toggle defaultChecked label="Honest fallback" />}
        />
        <Separator />
        <div className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-2">
          <FormField
            label="Confidence threshold"
            hint="Below this, the assistant uses the honest fallback."
            renderControl={(p) => <Input {...p} type="number" defaultValue="0.6" step="0.05" min="0" max="1" />}
          />
          <FormField
            label="Max sources per answer"
            renderControl={(p) => <Input {...p} type="number" defaultValue="5" min="1" max="10" />}
          />
        </div>
        <div className="rounded-lg border border-border bg-surface-muted/50 p-3 text-xs text-foreground-muted">
          Provider selection is managed in the AI Management Center. Switching between providers is not enabled in
          this release.
        </div>
        <div className="mt-2 flex justify-end">
          <Button>Save configuration</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function CategorySettings() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardContent className="pt-6">
          <CategoryManager title="Knowledge categories" description="Used to organise KB articles." initial={knowledgeCategorySettings} />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <CategoryManager title="Video categories" description="Used to organise the training library." initial={videoCategorySettings} />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <CategoryManager title="Newsletter categories" description="Used to organise newsletters." initial={newsletterCategorySettings} />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <CategoryManager title="Alert categories" description="Used to classify IT alerts." initial={alertCategorySettings} />
        </CardContent>
      </Card>
    </div>
  );
}
