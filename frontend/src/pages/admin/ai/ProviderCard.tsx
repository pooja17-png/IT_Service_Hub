import { Check, Lock } from 'lucide-react';

import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { AIProvider } from '@/types';

/**
 * ProviderCard — a future-provider configuration tile (Blueprint §5 non-goal:
 * "Do NOT implement provider switching yet"). Presentational only: the active
 * provider is locked in, others show as "planned" and their controls are
 * disabled, communicating the roadmap without enabling a switch.
 */
export function ProviderCard({ provider }: { provider: AIProvider }) {
  const isActive = provider.state === 'active';

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-xl border p-5 transition-shadow',
        isActive
          ? 'border-brand-300 bg-brand-50/40 shadow-sm dark:border-brand-700 dark:bg-brand-950/30'
          : 'border-border bg-surface',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground">{provider.name}</h3>
          <p className="mt-0.5 text-sm text-foreground-muted">{provider.description}</p>
        </div>
        {isActive ? (
          <Badge variant="success">
            <Check className="size-3" aria-hidden />
            Active
          </Badge>
        ) : (
          <Badge variant="neutral">Planned</Badge>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {provider.models.map((m) => (
          <span
            key={m}
            className="rounded-md border border-border bg-surface-muted px-2 py-0.5 font-mono text-2xs text-foreground-muted"
          >
            {m}
          </span>
        ))}
      </div>

      <div className="mt-1 flex items-center justify-between border-t border-border pt-3">
        <span className="flex items-center gap-1.5 text-xs text-foreground-subtle">
          <Lock className="size-3.5" aria-hidden />
          Switching arrives in a later release
        </span>
        <Button variant="secondary" size="sm" disabled>
          {isActive ? 'Configure' : 'Enable'}
        </Button>
      </div>
    </div>
  );
}
