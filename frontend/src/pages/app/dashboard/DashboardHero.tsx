import { motion } from 'framer-motion';
import { ArrowRight, CornerDownLeft, Search, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { ROUTES } from '@/constants/routes';
import { searchPlaceholders, suggestedPrompts } from '@/mocks';
import { fadeInUp } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { UserProfile } from '@/types';

/** Greeting keyed to the local time of day. Pure — accepts an injectable hour. */
function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

interface DashboardHeroProps {
  user: UserProfile;
}

/**
 * DashboardHero — the visual centerpiece (Blueprint §13.2). A personalized
 * greeting above an oversized AI search field. The field is UI-only: it rotates
 * example prompts and, on submit, routes into the (future) search screen with
 * the query. Designed so the AI experience reads as if it already exists.
 */
export function DashboardHero({ user }: DashboardHeroProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  const firstName = user.name.split(' ')[0] ?? user.name;
  const greeting = greetingFor(new Date().getHours());

  // Rotate the example prompt while the field is idle — implies live AI.
  useEffect(() => {
    if (value || focused) return;
    const id = window.setInterval(() => {
      setPlaceholderIndex((index) => (index + 1) % searchPlaceholders.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [value, focused]);

  // Focus the hero search on "/" — the primary way into the AI experience.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const submit = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    void navigate(`${ROUTES.app.search}?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <motion.section
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="border-border bg-surface relative overflow-hidden rounded-2xl border p-6 shadow-sm sm:p-8 lg:p-10"
    >
      {/* Ambient brand wash — premium, restrained (design-system utility). */}
      <div className="bg-brand-mesh pointer-events-none absolute inset-0" aria-hidden />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />

      <div className="relative">
        <div className="border-brand-200 bg-brand-50/70 text-brand-700 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium">
          <Sparkles className="size-3.5" aria-hidden />
          AI-powered workspace
        </div>

        <h1 className="text-foreground mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          {greeting}, <span className="text-gradient-brand">{firstName}</span>
        </h1>
        <p className="text-foreground-muted mt-2 max-w-2xl text-base">
          Ask anything about your IT tools, or search across knowledge, videos and alerts — answered
          from your organization’s approved sources.
        </p>

        {/* Hero AI search — the flagship element. */}
        <form
          className="mt-7"
          onSubmit={(event) => {
            event.preventDefault();
            submit(value);
          }}
          role="search"
        >
          <div
            className={cn(
              'group bg-surface/90 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-md backdrop-blur-sm transition-[border-color,box-shadow] sm:px-5 sm:py-4',
              focused
                ? 'border-ring ring-ring/15 shadow-lg ring-4'
                : 'border-border-strong hover:border-brand-300',
            )}
          >
            <Search className="text-brand-500 size-5 shrink-0 sm:size-6" aria-hidden />
            <input
              ref={inputRef}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              type="search"
              role="searchbox"
              aria-label="Ask AI or search the knowledge base"
              placeholder={searchPlaceholders[placeholderIndex]}
              className="text-foreground placeholder:text-foreground-subtle min-w-0 flex-1 bg-transparent text-base outline-none sm:text-lg"
            />
            <kbd className="border-border bg-surface-muted text-2xs text-foreground-subtle pointer-events-none hidden items-center gap-1 rounded-md border px-2 py-1 font-medium sm:inline-flex">
              <CornerDownLeft className="size-3" aria-hidden />
              Enter
            </kbd>
            <button
              type="submit"
              aria-label="Ask AI"
              className="bg-primary text-primary-foreground shadow-brand hover:bg-primary-emphasis inline-flex size-10 shrink-0 items-center justify-center rounded-xl transition-[transform,background-color] hover:-translate-y-px active:translate-y-0 active:scale-95 sm:size-11"
            >
              <ArrowRight className="size-5" aria-hidden />
            </button>
          </div>
        </form>

        {/* Quick suggested prompts — one tap into the assistant. */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-foreground-subtle text-xs font-medium">Try:</span>
          {suggestedPrompts.slice(0, 4).map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              onClick={() => submit(prompt.prompt)}
              className="border-border bg-surface text-foreground-muted hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950/40 dark:hover:text-brand-200 rounded-full border px-3 py-1 text-xs font-medium transition-colors"
            >
              {prompt.label}
            </button>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
