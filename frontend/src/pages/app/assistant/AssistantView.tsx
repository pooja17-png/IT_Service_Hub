import { PlusCircle, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { useAskAi } from '@/api/hooks';
import { isApiError } from '@/api/errors';
import { Breadcrumb, PageContainer } from '@/components/common';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { AssistantRelated } from '@/mocks';

import type { AssistantMessage, ChatMessage, UserMessage } from './assistant-types';
import { aiAnswerToAssistantAnswer } from './map-answer';
import {
  AssistantEmptyState,
  ContextPanel,
  ConversationThread,
  PromptComposer,
} from './components';

/**
 * AssistantView — the flagship AI Knowledge Assistant (Blueprint §15; §33.4 demo
 * highlight). Designed as an intelligent enterprise *workspace*, not a chatbot:
 * a conversational main column paired with a dynamic contextual panel that keeps
 * knowledge, videos, and alerts one glance away. Before the first question it
 * shows a rich empty state (greeting, suggestions, quick actions, recent
 * searches); once a conversation starts it becomes a premium thread with a
 * docked composer.
 *
 * Answers come from the live Enterprise AI Engine (`POST /ai/ask`): grounded,
 * cited, confidence-scored responses over the approved corpus. Conversation
 * memory is threaded via the returned `conversation_id`, so follow-ups keep
 * context. The transcript itself is ephemeral to the visit; "New conversation"
 * resets it and starts a fresh server-side conversation.
 */
export function AssistantView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isDesktop = useMediaQuery('(min-width: 64rem)');
  const askAiMutation = useAskAi();

  const [messages, setMessages] = useState<readonly ChatMessage[]>([]);
  const [composerValue, setComposerValue] = useState('');
  // The server-side conversation this thread belongs to (for memory).
  const conversationIdRef = useRef<string | null>(null);

  // Monotonic id source — avoids Date.now()/random in render and keeps keys stable.
  const idCounter = useRef(0);
  const nextId = () => {
    idCounter.current += 1;
    return `msg_${idCounter.current}`;
  };

  const thinking = askAiMutation.isPending;
  const hasConversation = messages.length > 0 || thinking;

  /**
   * Ask a question: append the user turn, then call the AI engine and append the
   * grounded answer. Follow-ups reuse the conversation id so the engine keeps
   * context. Timestamps are stamped in the browser (safe here).
   */
  const ask = useCallback(
    (raw: string) => {
      const question = raw.trim();
      if (!question || askAiMutation.isPending) return;

      const userMessage: UserMessage = {
        id: nextId(),
        role: 'user',
        text: question,
        at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setComposerValue('');

      askAiMutation.mutate(
        {
          question,
          ...(conversationIdRef.current
            ? { conversationId: conversationIdRef.current }
            : {}),
        },
        {
          onSuccess: (ai) => {
            conversationIdRef.current = ai.conversationId;
            const assistantMessage: AssistantMessage = {
              id: nextId(),
              role: 'assistant',
              question,
              answer: aiAnswerToAssistantAnswer(ai),
              at: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, assistantMessage]);
          },
          onError: (err) => {
            toast.error(
              isApiError(err)
                ? err.userMessage
                : 'The assistant is unavailable right now. Please try again.',
            );
          },
        },
      );
    },
    [askAiMutation],
  );

  // Hydrate from a `?q=` param handed over by the KB / dashboard / article page.
  // Consume it once so a refresh doesn't re-ask, matching the search-first flow.
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (hydratedRef.current) return;
    const seeded = searchParams.get('q');
    if (seeded && seeded.trim()) {
      hydratedRef.current = true;
      ask(seeded);
      const next = new URLSearchParams(searchParams);
      next.delete('q');
      next.delete('articleId');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, ask, setSearchParams]);

  const newConversation = () => {
    conversationIdRef.current = null;
    setMessages([]);
    setComposerValue('');
  };

  // The contextual panel mirrors the most recent answer's related content.
  const activeRelated: AssistantRelated | null = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m && m.role === 'assistant') return m.answer.related;
    }
    return null;
  })();

  return (
    <PageContainer size="wide" className="flex min-h-[calc(100dvh-4rem)] flex-col">
      {/* Header: breadcrumb + title + new-conversation reset */}
      <header className="flex flex-col gap-3 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Breadcrumb homePath={ROUTES.app.dashboard} items={[{ label: 'AI Assistant' }]} />
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-sm">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                AI Assistant
              </h1>
              <p className="text-xs text-foreground-muted">
                Grounded, cited answers from your approved knowledge
              </p>
            </div>
          </div>
        </div>

        {hasConversation && (
          <Button
            variant="secondary"
            size="sm"
            onClick={newConversation}
            leftIcon={<PlusCircle />}
            className="w-fit"
          >
            New conversation
          </Button>
        )}
      </header>

      {/* Main workspace: conversation column + contextual panel */}
      <div className="grid flex-1 grid-cols-1 gap-8 lg:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col">
          {!hasConversation ? (
            <div className="flex flex-1 items-center py-4">
              <AssistantEmptyState
                onAsk={ask}
                composerValue={composerValue}
                onComposerChange={setComposerValue}
              />
            </div>
          ) : (
            <div className="flex flex-1 flex-col">
              <div className="flex-1 pb-6">
                <ConversationThread messages={messages} thinking={thinking} onAsk={ask} />
              </div>

              {/* Docked composer — sticky at the bottom of the conversation column */}
              <div className="sticky bottom-0 z-10 -mx-4 bg-canvas/80 px-4 pb-4 pt-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
                <div className="mx-auto max-w-3xl">
                  <PromptComposer
                    variant="docked"
                    value={composerValue}
                    onValueChange={setComposerValue}
                    onSubmit={ask}
                    busy={thinking}
                  />
                  <p className="mt-2 text-center text-2xs text-foreground-subtle">
                    The AI Assistant can make mistakes — always verify critical steps against the
                    cited sources.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Contextual workspace panel — desktop only (folds into main flow on mobile) */}
        {isDesktop && (
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <ContextPanel activeRelated={activeRelated} onAsk={ask} />
            </div>
          </aside>
        )}
      </div>
    </PageContainer>
  );
}
