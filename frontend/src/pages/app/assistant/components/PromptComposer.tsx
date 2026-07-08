import { CornerDownLeft, Paperclip, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

/** Placeholder examples cycled through the composer while it's empty. */
const PLACEHOLDERS: readonly string[] = [
  'VPN isn’t connecting…',
  'How do I reset my password?',
  'Outlook crashes on startup.',
  'I need to install software.',
  'Set up a network printer…',
];

interface PromptComposerProps {
  onSubmit: (value: string) => void;
  /** Disables input while the assistant is "responding" (typing state). */
  busy?: boolean;
  /**
   * `hero` — the oversized empty-state composer (larger, glowing).
   * `docked` — the compact bar pinned under an active conversation.
   */
  variant?: 'hero' | 'docked';
  /** Controlled value (lets suggestion cards prefill the box). */
  value: string;
  onValueChange: (value: string) => void;
  autoFocus?: boolean;
}

/**
 * PromptComposer — the assistant's input surface (Blueprint §12.3, §15.1). A
 * single reusable composer serves both the empty-state hero and the docked
 * conversation bar, so the "ask" experience is identical everywhere. The
 * textarea auto-grows, Enter sends (Shift+Enter for a newline), and an animated
 * placeholder keeps the empty state alive. Attach is a visible-but-inert
 * affordance (UI-only) signalling future capability without implying it works.
 */
export function PromptComposer({
  onSubmit,
  busy = false,
  variant = 'hero',
  value,
  onValueChange,
  autoFocus = false,
}: PromptComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const isHero = variant === 'hero';
  const trimmed = value.trim();

  // Cycle the placeholder only while the field is empty.
  useEffect(() => {
    if (value) return;
    const id = window.setInterval(() => {
      setPlaceholderIndex((i) => (i + 1) % PLACEHOLDERS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [value]);

  // Auto-grow the textarea to fit its content (capped by max-height in CSS).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, isHero ? 200 : 160)}px`;
  }, [value, isHero]);

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus();
  }, [autoFocus]);

  const submit = () => {
    if (!trimmed || busy) return;
    onSubmit(trimmed);
  };

  return (
    <div className="group relative w-full">
      {/* Brand glow behind the composer, intensifying on focus. */}
      <div
        className={cn(
          'pointer-events-none absolute -inset-1.5 rounded-3xl bg-brand-500/10 opacity-0 blur-xl transition-opacity duration-300 group-focus-within:opacity-100',
          isHero && 'group-focus-within:opacity-100',
        )}
        aria-hidden
      />

      <div
        className={cn(
          'relative flex flex-col rounded-2xl border border-input bg-surface shadow-lg transition-[box-shadow,border-color] duration-200',
          'focus-within:border-ring focus-within:shadow-xl focus-within:ring-4 focus-within:ring-ring/15',
        )}
      >
        <div className="flex items-end gap-2 px-4 pt-3.5 sm:px-5">
          <Sparkles
            className={cn('mb-2.5 size-5 shrink-0 text-brand-500', !isHero && 'mb-2 size-4.5')}
            aria-hidden
          />
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder={PLACEHOLDERS[placeholderIndex]}
            aria-label="Ask the AI Assistant"
            disabled={busy}
            className={cn(
              'w-full resize-none bg-transparent py-2 text-foreground outline-none placeholder:text-foreground-subtle disabled:opacity-60',
              isHero ? 'text-base sm:text-lg' : 'text-sm sm:text-base',
            )}
          />
        </div>

        <div className="flex items-center justify-between gap-3 px-3 pb-3 pt-1 sm:px-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Attach a file (coming soon)"
              title="Attach a file — coming soon"
              className="flex size-8 items-center justify-center rounded-lg text-foreground-subtle transition-colors hover:bg-surface-muted hover:text-foreground"
            >
              <Paperclip className="size-4" aria-hidden />
            </button>
            <span className="hidden items-center gap-1 text-2xs text-foreground-subtle sm:inline-flex">
              <ShieldNote />
            </span>
          </div>

          <button
            type="button"
            onClick={submit}
            disabled={!trimmed || busy}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-brand transition-[transform,background-color,opacity] duration-200',
              'hover:bg-primary-emphasis hover:-translate-y-px active:translate-y-0 active:scale-[0.98]',
              'disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:translate-y-0',
            )}
          >
            <span className="hidden sm:inline">Ask AI</span>
            <span className="inline-flex items-center gap-1 sm:hidden">
              <CornerDownLeft className="size-4" aria-hidden />
            </span>
            <CornerDownLeft className="hidden size-3.5 opacity-70 sm:inline" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Tiny reassurance line — answers stay grounded in approved knowledge. */
function ShieldNote() {
  return <>Grounded in your organization’s approved knowledge · Enter to send</>;
}
