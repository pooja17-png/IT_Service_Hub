import { Check, Copy, LifeBuoy, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/utils';
import type { AnswerVote } from '../assistant-types';

interface AiResponseActionsProps {
  /** Plain-text rendering of the answer, for Copy Answer. */
  answerText: string;
  /** Whether the "Explain Simpler" restatement is currently shown. */
  simplified: boolean;
  onToggleSimplify: () => void;
  vote: AnswerVote;
  onVote: (vote: 'up' | 'down') => void;
  onRaiseTicket: () => void;
}

/**
 * AiResponseActions — the action bar on every AI answer (Blueprint §15.1/§15.4).
 * Bundles the four expected affordances: Copy Answer, Explain Simpler, the
 * Helpful? thumbs feedback, and a forward-looking Raise Ticket (clearly a future
 * capability). Feedback is a one-time vote captured in local state; copy uses the
 * clipboard with a confirming state. All UI-only — no events leave the browser.
 */
export function AiResponseActions({
  answerText,
  simplified,
  onToggleSimplify,
  vote,
  onVote,
  onRaiseTicket,
}: AiResponseActionsProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(answerText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable — silently ignore, matching ShareButton. */
    }
  };

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
      <ActionButton
        onClick={() => void copy()}
        icon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        active={copied}
      >
        {copied ? 'Copied' : 'Copy answer'}
      </ActionButton>

      <ActionButton
        onClick={onToggleSimplify}
        icon={<Sparkles className="size-3.5" />}
        active={simplified}
      >
        {simplified ? 'Show full answer' : 'Explain simpler'}
      </ActionButton>

      <ActionButton
        onClick={onRaiseTicket}
        icon={<LifeBuoy className="size-3.5" />}
      >
        Raise ticket
        <span className="ml-1 rounded bg-surface-muted px-1 py-px text-[0.625rem] font-medium text-foreground-subtle">
          Soon
        </span>
      </ActionButton>

      {/* Helpful? feedback — pushed to the right on wider screens. */}
      <div className="ml-auto flex items-center gap-2">
        {vote ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
            <Check className="size-3.5" aria-hidden />
            {vote === 'up' ? 'Thanks for the feedback' : 'Thanks — we’ll improve this'}
          </span>
        ) : (
          <>
            <span className="text-xs font-medium text-foreground-muted">Helpful?</span>
            <button
              type="button"
              onClick={() => onVote('up')}
              aria-label="This answer was helpful"
              className="flex size-8 items-center justify-center rounded-lg border border-border text-foreground-muted transition-colors hover:border-success/40 hover:bg-success-subtle hover:text-success"
            >
              <ThumbsUp className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onVote('down')}
              aria-label="This answer was not helpful"
              className="flex size-8 items-center justify-center rounded-lg border border-border text-foreground-muted transition-colors hover:border-danger/40 hover:bg-danger-subtle hover:text-danger"
            >
              <ThumbsDown className="size-4" aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

interface ActionButtonProps {
  onClick: () => void;
  icon: React.ReactNode;
  active?: boolean;
  children: React.ReactNode;
}

function ActionButton({ onClick, icon, active, children }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
        active
          ? 'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200'
          : 'border-border bg-surface text-foreground-muted hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 dark:hover:border-brand-800 dark:hover:bg-brand-950/40 dark:hover:text-brand-200',
      )}
    >
      {icon}
      {children}
    </button>
  );
}
