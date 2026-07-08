import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

import { useAuth } from '@/auth';
import { staggerContainer } from '@/lib/motion';
import { assistantSuggestions } from '@/mocks';

import { AssistantQuickActions } from './AssistantQuickActions';
import { PromptComposer } from './PromptComposer';
import { RecentSearchesRow } from './RecentSearchesRow';
import { SuggestionCard } from './SuggestionCard';

interface AssistantEmptyStateProps {
  onAsk: (question: string) => void;
  composerValue: string;
  onComposerChange: (value: string) => void;
}

/** Greet by first name for a personal, premium welcome. */
function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

/**
 * AssistantEmptyState — the welcome canvas shown before the first question
 * (Blueprint §15.1 empty state; §33.4 demo highlight). A large greeting sits
 * above the oversized composer; beneath it, beautiful suggestion cards, quick
 * actions, and recent searches make the very first interaction effortless. This
 * is the moment that must communicate trust, intelligence, and speed at a glance.
 */
export function AssistantEmptyState({
  onAsk,
  composerValue,
  onComposerChange,
}: AssistantEmptyStateProps) {
  const { user } = useAuth();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
        className="flex flex-col items-center text-center"
      >
        <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200">
          <Sparkles className="size-3.5" aria-hidden />
          Enterprise AI · Grounded in approved knowledge
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Hi {firstName(user?.fullName ?? 'there')}, how can I{' '}
          <span className="text-gradient-brand">help you today?</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm text-foreground-muted sm:text-base">
          Ask me anything about your IT environment — I’ll give you a clear, cited answer drawn
          from your organization’s approved knowledge, in seconds.
        </p>
      </motion.div>

      {/* Composer */}
      <div className="mt-8 w-full">
        <PromptComposer
          variant="hero"
          value={composerValue}
          onValueChange={onComposerChange}
          onSubmit={onAsk}
          autoFocus
        />
      </div>

      {/* Suggestion cards */}
      <div className="mt-10 w-full">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
          Popular things I can help with
        </p>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {assistantSuggestions.map((suggestion) => (
            <SuggestionCard key={suggestion.id} suggestion={suggestion} onSelect={onAsk} />
          ))}
        </motion.div>
      </div>

      {/* Quick actions + recent searches */}
      <div className="mt-10 grid w-full grid-cols-1 gap-8 lg:grid-cols-2">
        <div>
          <p className="mb-2.5 text-xs font-semibold text-foreground-muted">Quick actions</p>
          <AssistantQuickActions />
        </div>
        <RecentSearchesRow onSelect={onAsk} />
      </div>
    </div>
  );
}
