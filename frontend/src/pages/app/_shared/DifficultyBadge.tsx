import { BarChart, Signal, TrendingUp } from 'lucide-react';

import { Badge } from '@/components/ui';
import type { VideoDifficulty } from '@/types';

/**
 * DifficultyBadge — maps a learning difficulty to an icon + label + tone so it
 * always reads without relying on color alone (Blueprint §27). Shared by the
 * video cards and the video detail page.
 */
const config: Record<
  VideoDifficulty,
  { label: string; variant: 'success' | 'info' | 'warning'; icon: typeof Signal }
> = {
  beginner: { label: 'Beginner', variant: 'success', icon: Signal },
  intermediate: { label: 'Intermediate', variant: 'info', icon: BarChart },
  advanced: { label: 'Advanced', variant: 'warning', icon: TrendingUp },
};

export function DifficultyBadge({ difficulty }: { difficulty: VideoDifficulty }) {
  const { label, variant, icon: Icon } = config[difficulty];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {label}
    </Badge>
  );
}
