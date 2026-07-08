import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { toast } from '@/components/ui';
import { formatRelativeTime } from '@/lib/format';
import { simplifyAnswer } from '@/mocks';
import { fadeInUp } from '@/lib/motion';
import type { AssistantMessage, AnswerVote } from '../assistant-types';
import { answerToPlainText, resolveRelated } from '../resolve-related';
import { AiResponseActions } from './AiResponseActions';
import { AiRelatedResources } from './AiRelatedResources';
import { ConfidenceIndicator } from './ConfidenceIndicator';
import { FollowUpSuggestions } from './FollowUpSuggestions';
import { SourcesUsed } from './SourcesUsed';

interface AiMessageCardProps {
  message: AssistantMessage;
  /** Ask a follow-up question (also used by follow-up chips). */
  onAsk: (question: string) => void;
  /** Whether the composer is currently busy (disables interactive follow-ups). */
  busy?: boolean;
}

/**
 * AiMessageCard — the flagship AI answer card (Blueprint §15 assistant, §33.4
 * demo highlight). A single premium surface carries everything that makes the
 * assistant feel enterprise-grade and trustworthy: the answer, a confidence
 * indicator, the governed sources it used, related knowledge/videos/alerts, an
 * action bar (copy / explain simpler / feedback / raise ticket), suggested
 * follow-ups, and a timestamp. Fades in on arrival for calm, meaningful motion.
 */
export function AiMessageCard({ message, onAsk, busy }: AiMessageCardProps) {
  const { answer } = message;
  const [vote, setVote] = useState<AnswerVote>(null);
  const [simplified, setSimplified] = useState(false);

  const related = useMemo(() => resolveRelated(answer.related), [answer.related]);
  const plainText = useMemo(
    () => answerToPlainText(answer.summary, answer.paragraphs, answer.steps),
    [answer.summary, answer.paragraphs, answer.steps],
  );

  const handleVote = (next: 'up' | 'down') => {
    setVote(next);
    toast.success(
      next === 'up' ? 'Thanks — glad this helped!' : 'Thanks for the feedback. We’ll improve this answer.',
    );
  };

  const handleRaiseTicket = () => {
    toast.info('Ticketing is coming soon', {
      description: 'Soon you’ll be able to escalate straight from an answer to the IT Service Desk.',
    });
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="flex gap-3 sm:gap-4">
      {/* Assistant identity mark */}
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-sm">
        <Sparkles className="size-4" aria-hidden />
      </span>

      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-sm border border-border bg-surface p-4 shadow-sm sm:p-5">
          {/* Header: name + confidence */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">AI Assistant</span>
              <span className="text-2xs text-foreground-subtle">·</span>
              <span className="text-2xs text-foreground-subtle">
                {formatRelativeTime(message.at)}
              </span>
            </div>
            <ConfidenceIndicator confidence={answer.confidence} />
          </div>

          {/* Answer body */}
          <div className="space-y-3 text-sm leading-relaxed text-foreground sm:text-[0.95rem]">
            <p className="font-medium">{answer.summary}</p>

            {simplified ? (
              <p className="rounded-xl border border-brand-200 bg-brand-50/60 p-3 text-foreground-muted dark:border-brand-800 dark:bg-brand-950/30">
                {simplifyAnswer(answer)}
              </p>
            ) : (
              <>
                {answer.paragraphs.map((para, i) => (
                  <p key={i} className="text-foreground-muted">
                    {para}
                  </p>
                ))}

                {answer.steps && answer.steps.length > 0 && (
                  <ol className="mt-1 space-y-2">
                    {answer.steps.map((step, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-2xs font-semibold text-brand-700 dark:bg-brand-900/50 dark:text-brand-200">
                          {i + 1}
                        </span>
                        <span className="text-foreground-muted">{step}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </div>

          {/* Sources used */}
          <SourcesUsed sources={answer.sources} />

          {/* Related knowledge / videos / alerts */}
          <AiRelatedResources
            articles={related.articles}
            videos={related.videos}
            alerts={related.alerts}
          />

          {/* Action bar */}
          <AiResponseActions
            answerText={plainText}
            simplified={simplified}
            onToggleSimplify={() => setSimplified((s) => !s)}
            vote={vote}
            onVote={handleVote}
            onRaiseTicket={handleRaiseTicket}
          />
        </div>

        {/* Follow-ups sit outside the card, inviting the next turn */}
        <FollowUpSuggestions followUps={answer.followUps} onSelect={onAsk} disabled={busy} />
      </div>
    </motion.div>
  );
}
