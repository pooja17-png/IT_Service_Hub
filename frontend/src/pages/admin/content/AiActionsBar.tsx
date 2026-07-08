import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import type { AiAction } from './content-config';

/**
 * AiActionsBar — the UI-only AI assistant strip inside the content editor
 * (Blueprint §17 "AI features"). Each content type supplies its own actions via
 * config (summary/improve/tags for KB, transcript for video, etc.). Actions are
 * intentionally non-functional this sprint: clicking surfaces a "working…" toast
 * so the workflow reads complete without wiring a model.
 */
export function AiActionsBar({ actions }: { actions: readonly AiAction[] }) {
  if (actions.length === 0) return null;

  return (
    <div className="rounded-lg border border-brand-200/70 bg-brand-50/60 p-3 dark:border-brand-900/60 dark:bg-brand-950/30">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-brand-200">
        <Sparkles className="size-3.5" aria-hidden />
        AI assist
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => toast.info(action.pending)}
              className="inline-flex items-center gap-1.5 rounded-md border border-brand-200 bg-surface px-2.5 py-1.5 text-xs font-medium text-brand-700 shadow-xs transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-brand-800 dark:text-brand-200 dark:hover:bg-brand-950/50"
            >
              <Icon className="size-3.5" aria-hidden />
              {action.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
