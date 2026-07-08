import { Bell, BookOpen, LifeBuoy, PlayCircle, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { toast } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { assistantQuickActions, type AssistantQuickAction } from '@/mocks';

const iconMap: Record<AssistantQuickAction['icon'], LucideIcon> = {
  BookOpen,
  PlayCircle,
  Bell,
  LifeBuoy,
};

/**
 * AssistantQuickActions — fast routes into the rest of the platform from the
 * empty state (Blueprint §12.1 "same shell", §16). Reinforces that the assistant
 * is the front door to knowledge, videos, and alerts — not a walled garden.
 * "Raise a ticket" is a clearly-future action (toast), matching the answer card.
 */
export function AssistantQuickActions() {
  const navigate = useNavigate();

  const go = (action: AssistantQuickAction) => {
    switch (action.to) {
      case 'knowledge':
        return void navigate(ROUTES.app.knowledge);
      case 'videos':
        return void navigate(ROUTES.app.videos);
      case 'alerts':
        return void navigate(ROUTES.app.alerts);
      case 'ticket':
        return toast.info('Ticketing is coming soon', {
          description: 'You’ll be able to raise a support ticket without leaving the assistant.',
        });
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {assistantQuickActions.map((action) => {
        const Icon = iconMap[action.icon];
        return (
          <button
            key={action.id}
            type="button"
            onClick={() => go(action)}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground-muted shadow-xs transition-[colors,transform] hover:-translate-y-px hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 dark:hover:border-brand-800 dark:hover:bg-brand-950/40 dark:hover:text-brand-200"
          >
            <Icon className="size-4 text-brand-500" aria-hidden />
            {action.label}
          </button>
        );
      })}
    </div>
  );
}
