import type { AssistantAnswer } from '@/mocks';

/**
 * Runtime conversation types for the AI Assistant screen. These describe the
 * *in-session* message list rendered by the UI — deliberately separate from the
 * domain content model (`@/types`) and the seed answer library (`@/mocks`).
 *
 * NOTE: this is ephemeral view state only. Nothing here is persisted; the thread
 * lives in component state for the length of the visit and resets on reload.
 */

/** A message authored by the person using the assistant. */
export interface UserMessage {
  readonly id: string;
  readonly role: 'user';
  readonly text: string;
  /** ISO timestamp captured when the message was sent. */
  readonly at: string;
}

/** A message produced by the (mock) assistant, carrying a full answer payload. */
export interface AssistantMessage {
  readonly id: string;
  readonly role: 'assistant';
  /** The question this answer responds to (for the Explain Simpler flow). */
  readonly question: string;
  readonly answer: AssistantAnswer;
  readonly at: string;
}

/** Either party's message. */
export type ChatMessage = UserMessage | AssistantMessage;

/** Feedback captured against an answer (UI-only, one vote per message). */
export type AnswerVote = 'up' | 'down' | null;
