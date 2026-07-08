import { ArrowRight, Sparkles } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { KnowledgeArticle } from '@/types';

interface AskAiAboutArticleProps {
  article: KnowledgeArticle;
  /** Opens the AI Assistant with this article as context (UI-only flow). */
  onAsk: (article: KnowledgeArticle) => void;
  /** `panel` = full contextual card; `inline` = compact header button. */
  variant?: 'panel' | 'inline';
  className?: string;
}

/**
 * AskAiAboutArticle — the "Ask AI about this Article" affordance (AI-first
 * enhancement). It signals that the assistant is woven into the knowledge
 * platform, not a separate chatbot: the panel makes explicit that *this* article
 * is passed as context. Clicking routes into the assistant carrying the article
 * (handled by the caller); no AI runs here yet — this is the UI + interaction
 * flow only.
 */
export function AskAiAboutArticle({
  article,
  onAsk,
  variant = 'panel',
  className,
}: AskAiAboutArticleProps) {
  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={() => onAsk(article)}
        className={cn(
          'inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground shadow-brand transition-[transform,background-color] duration-200 hover:bg-primary-emphasis hover:-translate-y-px active:translate-y-0 active:scale-[0.98]',
          className,
        )}
      >
        <Sparkles className="size-4" aria-hidden />
        Ask AI about this article
      </button>
    );
  }

  return (
    <section
      className={cn(
        'bg-brand-mesh relative overflow-hidden rounded-2xl border border-brand-200 bg-surface p-5 dark:border-brand-800',
        className,
      )}
      aria-label="Ask the AI Assistant about this article"
    >
      <div className="flex items-start gap-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-brand">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">Ask AI about this article</h3>
          <p className="mt-1 text-xs leading-relaxed text-foreground-muted">
            Get a grounded answer, a simpler explanation, or the next step — with this article
            passed in as context.
          </p>

          <button
            type="button"
            onClick={() => onAsk(article)}
            className="group mt-3.5 inline-flex w-full items-center justify-between gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground shadow-brand transition-[transform,background-color] duration-200 hover:bg-primary-emphasis active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="size-4" aria-hidden />
              Start with this article
            </span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </button>

          {/* Context chip — makes the "passed as context" behaviour visible. */}
          <p className="mt-3 flex items-center gap-1.5 text-2xs text-foreground-subtle">
            <span
              className="inline-block size-1.5 rounded-full bg-success"
              aria-hidden
            />
            Context: <span className="truncate font-medium text-foreground-muted">{article.title}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
