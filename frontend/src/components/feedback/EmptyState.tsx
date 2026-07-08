import { type LucideIcon, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface EmptyStateProps {
  /** Icon that visually represents the empty context. */
  icon?: LucideIcon;
  title: string;
  /** One line that teaches what this area is and how to start (Blueprint §19.2). */
  description?: string;
  /** Primary action (e.g. "Ask the AI Assistant"). */
  action?: ReactNode;
  className?: string;
}

/**
 * EmptyState — never a blank screen. Explains the context and offers a next
 * step, per Blueprint §19.2 ("Empty states teach ... never blank").
 */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-14 text-center',
        className,
      )}
    >
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-foreground-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
