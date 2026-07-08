import { ArrowRight, Sparkles } from 'lucide-react';

import { cn } from '@/lib/utils';

interface AiActionButtonProps {
  /** The AI action label, e.g. "Ask AI about this video". */
  label: string;
  /** UI-only click — routes into the assistant carrying context (caller-owned). */
  onClick: () => void;
  /**
   * `panel` = a full contextual card (sidebar), `inline` = a compact header
   * button, `soft` = a low-emphasis tinted button for secondary placements.
   */
  variant?: 'panel' | 'inline' | 'soft';
  /** Panel-only: sub-copy explaining what the AI will do with the context. */
  description?: string;
  /** Panel-only: the context chip label (e.g. the video/newsletter title). */
  context?: string;
  className?: string;
}

/**
 * AiActionButton — the single AI-affordance primitive shared across Videos,
 * Newsletters, and Alerts ("Ask AI about this video", "Summarize newsletter",
 * "Explain this alert"). One component so every AI entry point looks and behaves
 * identically and clearly signals the assistant is woven into the platform, not
 * a separate chatbot (Blueprint §12.3). Mirrors the KB `AskAiAboutArticle`
 * styling exactly. No AI runs here yet — this is the UI + interaction flow only.
 */
export function AiActionButton({
  label,
  onClick,
  variant = 'inline',
  description,
  context,
  className,
}: AiActionButtonProps) {
  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground shadow-brand transition-[transform,background-color] duration-200 hover:bg-primary-emphasis hover:-translate-y-px active:translate-y-0 active:scale-[0.98]',
          className,
        )}
      >
        <Sparkles className="size-4" aria-hidden />
        {label}
      </button>
    );
  }

  if (variant === 'soft') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-700 transition-colors duration-200 hover:bg-brand-100 active:scale-[0.98] dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200 dark:hover:bg-brand-950/60',
          className,
        )}
      >
        <Sparkles className="size-4" aria-hidden />
        {label}
      </button>
    );
  }

  return (
    <section
      className={cn(
        'bg-brand-mesh relative overflow-hidden rounded-2xl border border-brand-200 bg-surface p-5 dark:border-brand-800',
        className,
      )}
      aria-label={label}
    >
      <div className="flex items-start gap-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-brand">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">{label}</h3>
          {description && (
            <p className="mt-1 text-xs leading-relaxed text-foreground-muted">{description}</p>
          )}

          <button
            type="button"
            onClick={onClick}
            className="group mt-3.5 inline-flex w-full items-center justify-between gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground shadow-brand transition-[transform,background-color] duration-200 hover:bg-primary-emphasis active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="size-4" aria-hidden />
              {label}
            </span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </button>

          {context && (
            <p className="mt-3 flex items-center gap-1.5 text-2xs text-foreground-subtle">
              <span className="inline-block size-1.5 rounded-full bg-success" aria-hidden />
              Context:{' '}
              <span className="truncate font-medium text-foreground-muted">{context}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
