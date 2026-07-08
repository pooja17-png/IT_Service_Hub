import { ShieldCheck } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { AssistantConfidence } from '@/mocks';

/**
 * ConfidenceIndicator — the trust cue on every AI answer (Blueprint §15.2,
 * §27 "never color alone"). A three-segment meter plus an explicit label
 * communicates how grounded the response is, reinforcing that the assistant is
 * honest about certainty rather than always sounding authoritative.
 */
const config: Record<
  AssistantConfidence,
  { label: string; filled: number; barClass: string; textClass: string }
> = {
  high: {
    label: 'High confidence',
    filled: 3,
    barClass: 'bg-success',
    textClass: 'text-success',
  },
  medium: {
    label: 'Medium confidence',
    filled: 2,
    barClass: 'bg-warning',
    textClass: 'text-warning-foreground',
  },
  low: {
    label: 'Low confidence',
    filled: 1,
    barClass: 'bg-danger',
    textClass: 'text-danger',
  },
};

interface ConfidenceIndicatorProps {
  confidence: AssistantConfidence;
  className?: string;
}

export function ConfidenceIndicator({ confidence, className }: ConfidenceIndicatorProps) {
  const { label, filled, barClass, textClass } = config[confidence];

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted px-2.5 py-1',
        className,
      )}
      title={`${label} — grounded in your organization’s approved knowledge`}
    >
      <ShieldCheck className={cn('size-3.5', textClass)} aria-hidden />
      <span className="flex items-center gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn(
              'h-3 w-1 rounded-full transition-colors',
              i < filled ? barClass : 'bg-border-strong',
            )}
          />
        ))}
      </span>
      <span className={cn('text-xs font-medium', textClass)}>{label}</span>
    </div>
  );
}
