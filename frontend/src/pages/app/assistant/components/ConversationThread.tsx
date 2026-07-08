import { useEffect, useRef } from 'react';

import type { ChatMessage } from '../assistant-types';
import { AiMessageCard } from './AiMessageCard';
import { TypingIndicator } from './TypingIndicator';
import { UserMessageBubble } from './UserMessageBubble';

interface ConversationThreadProps {
  messages: readonly ChatMessage[];
  /** True while the assistant is "composing" the next answer. */
  thinking: boolean;
  onAsk: (question: string) => void;
}

/**
 * ConversationThread — the scrolling transcript of the current session
 * (Blueprint §15.1 chat experience). Renders user bubbles and the flagship AI
 * answer cards in order, plus the typing indicator while an answer forms.
 * Auto-scrolls to the latest turn with smooth motion so the newest content is
 * always in view. Ephemeral view state only — nothing here is persisted.
 */
export function ConversationThread({ messages, thinking, onAsk }: ConversationThreadProps) {
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the newest message (or the typing indicator) in view as the thread grows.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, thinking]);

  return (
    <div className="flex flex-col gap-6">
      {messages.map((message) =>
        message.role === 'user' ? (
          <UserMessageBubble key={message.id} message={message} />
        ) : (
          <AiMessageCard key={message.id} message={message} onAsk={onAsk} busy={thinking} />
        ),
      )}

      {thinking && <TypingIndicator />}

      {/* Scroll anchor */}
      <div ref={endRef} />
    </div>
  );
}
