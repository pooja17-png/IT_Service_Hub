import { Check, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/utils';

interface HelpfulFeedbackProps {
  /** Notified once when the user votes; the article page records it server-side. */
  onVote?: (vote: 'up' | 'down') => void;
}

/**
 * HelpfulFeedback — the "Was this helpful? Yes / No" control on the article page
 * (Blueprint §15.4 feedback loop). Captures a one-time vote in local component
 * state and thanks the user; `onVote` forwards the vote so the detail page can
 * record it against the real engagement endpoint.
 */
export function HelpfulFeedback({ onVote }: HelpfulFeedbackProps) {
  const [vote, setVote] = useState<'up' | 'down' | null>(null);

  const castVote = (next: 'up' | 'down') => {
    setVote(next);
    onVote?.(next);
  };

  if (vote) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-success/30 bg-success-subtle px-4 py-3 text-sm text-success">
        <Check className="size-4 shrink-0" aria-hidden />
        <p className="font-medium">
          {vote === 'up' ? 'Thanks — glad this helped!' : 'Thanks for the feedback. We’ll improve this.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-medium text-foreground">Was this article helpful?</p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => castVote('up')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground-muted transition-colors',
            'hover:border-success/40 hover:bg-success-subtle hover:text-success',
          )}
        >
          <ThumbsUp className="size-4" aria-hidden />
          Yes
        </button>
        <button
          type="button"
          onClick={() => castVote('down')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground-muted transition-colors',
            'hover:border-danger/40 hover:bg-danger-subtle hover:text-danger',
          )}
        >
          <ThumbsDown className="size-4" aria-hidden />
          No
        </button>
      </div>
    </div>
  );
}
