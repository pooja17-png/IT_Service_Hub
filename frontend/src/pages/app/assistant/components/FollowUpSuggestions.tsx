import { ArrowRight, MessagesSquare } from 'lucide-react';

/**
 * FollowUpSuggestions — the "keep the conversation going" row beneath every
 * answer (Blueprint §15.1 follow-up experience). Offers the natural next
 * questions ("Still having issues?", "Need installation steps?") so the user is
 * always one tap from progressing, never staring at a dead end (§19.2).
 */
interface FollowUpSuggestionsProps {
  followUps: readonly string[];
  onSelect: (question: string) => void;
  disabled?: boolean | undefined;
}

export function FollowUpSuggestions({ followUps, onSelect, disabled }: FollowUpSuggestionsProps) {
  if (followUps.length === 0) return null;

  return (
    <div className="mt-5">
      <p className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted">
        <MessagesSquare className="size-3.5 text-brand-500" aria-hidden />
        Suggested follow-ups
      </p>
      <div className="flex flex-wrap gap-2">
        {followUps.map((question) => (
          <button
            key={question}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(question)}
            className="group inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground-muted shadow-xs transition-[colors,transform] hover:-translate-y-px hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 disabled:pointer-events-none disabled:opacity-50 dark:hover:border-brand-800 dark:hover:bg-brand-950/40 dark:hover:text-brand-200"
          >
            {question}
            <ArrowRight
              className="size-3 opacity-0 transition-[opacity,transform] group-hover:translate-x-0.5 group-hover:opacity-100"
              aria-hidden
            />
          </button>
        ))}
      </div>
    </div>
  );
}
