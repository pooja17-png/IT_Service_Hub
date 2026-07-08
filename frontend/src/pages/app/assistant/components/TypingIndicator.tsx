import { Sparkles } from 'lucide-react';

/**
 * TypingIndicator — the "assistant is thinking" state shown between a question
 * and its answer (Blueprint §18.2 meaningful motion; §33 "felt, not described").
 * Pairs an animated three-dot pulse with a soft loading shimmer standing in for
 * the response card, so latency reads as deliberate intelligence, not a stall.
 * UI-only: no request is in flight.
 */
export function TypingIndicator() {
  return (
    <div className="flex gap-3 sm:gap-4">
      {/* Assistant avatar — matches the answer card's identity mark. */}
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-sm">
        <Sparkles className="size-4" aria-hidden />
      </span>

      <div className="min-w-0 flex-1">
        <div
          className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-border bg-surface px-4 py-3 shadow-sm"
          role="status"
          aria-label="Assistant is composing a response"
        >
          <span className="flex items-center gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-2 rounded-full bg-brand-400 dark:bg-brand-300"
                style={{
                  animation: 'ish-typing 1.2s ease-in-out infinite',
                  animationDelay: `${i * 0.16}s`,
                }}
              />
            ))}
          </span>
          <span className="text-xs font-medium text-foreground-muted">
            Searching approved knowledge…
          </span>
        </div>

        {/* Loading shimmer — a ghost of the answer body forming below. */}
        <div className="mt-3 max-w-2xl space-y-2.5" aria-hidden>
          <ShimmerBar className="w-11/12" />
          <ShimmerBar className="w-4/5" />
          <ShimmerBar className="w-2/3" />
        </div>
      </div>
    </div>
  );
}

function ShimmerBar({ className }: { className?: string }) {
  return (
    <div
      className={`h-3 overflow-hidden rounded-full bg-surface-muted ${className ?? ''}`}
    >
      <div
        className="h-full w-full"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, color-mix(in oklch, var(--color-brand-200) 55%, transparent) 50%, transparent 100%)',
          backgroundSize: '200% 100%',
          animation: 'ish-shimmer 1.6s ease-in-out infinite',
        }}
      />
    </div>
  );
}
