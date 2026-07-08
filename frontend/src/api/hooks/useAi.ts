import { useMutation, useQuery } from '@tanstack/react-query';

import { api } from '@/api/client';
import { qk } from '@/api/queryKeys';
import type {
  WireAiAnalyticsOverview,
  WireAiAnswer,
  WireReindexResult,
} from '@/api/types';

/**
 * Enterprise AI Engine hooks (Blueprint §18). `useAskAi` sends a grounded
 * question and returns the full answer envelope — answer, confidence, cited
 * sources, related content, follow-ups, and (on low confidence) an honest
 * guidance message plus the offer to raise a ticket. `useAiAnalytics` powers the
 * admin AI-analytics dashboard; `useReindex` rebuilds the vector store.
 */

/** A cited source, domain-shaped for the assistant UI. */
export interface AiSource {
  ref: number;
  type: string;
  id: string;
  title: string;
  score: number;
  snippet: string;
}

export interface AiRelated {
  type: string;
  id: string;
  title: string;
  score: number;
}

/** The assistant answer as the UI consumes it (camelCase). */
export interface AiAnswer {
  conversationId: string;
  messageId: string;
  question: string;
  answer: string;
  confidence: number;
  answered: boolean;
  lowConfidence: boolean;
  sources: AiSource[];
  relatedArticles: AiRelated[];
  relatedVideos: AiRelated[];
  followups: string[];
  canRaiseTicket: boolean;
  guidance?: string;
  provider: string;
  responseMs: number;
}

function toAiAnswer(w: WireAiAnswer): AiAnswer {
  return {
    conversationId: w.conversation_id,
    messageId: w.message_id,
    question: w.question,
    answer: w.answer,
    confidence: w.confidence,
    answered: w.answered,
    lowConfidence: w.low_confidence,
    sources: w.sources.map((s) => ({
      ref: s.ref,
      type: s.type,
      id: s.id,
      title: s.title,
      score: s.score,
      snippet: s.snippet,
    })),
    relatedArticles: w.related_articles.map((r) => ({ ...r })),
    relatedVideos: w.related_videos.map((r) => ({ ...r })),
    followups: w.followups,
    canRaiseTicket: w.can_raise_ticket,
    ...(w.guidance ? { guidance: w.guidance } : {}),
    provider: w.provider,
    responseMs: w.response_ms,
  };
}

export interface AskParams {
  question: string;
  conversationId?: string;
  scope?: string[];
}

export function useAskAi() {
  return useMutation({
    mutationFn: async (params: AskParams): Promise<AiAnswer> => {
      const w = await api.post<WireAiAnswer>('ai/ask', {
        body: {
          question: params.question,
          ...(params.conversationId ? { conversation_id: params.conversationId } : {}),
          ...(params.scope ? { scope: params.scope } : {}),
        },
      });
      return toAiAnswer(w);
    },
  });
}

/** Admin AI-analytics overview (camelCased for the dashboard). */
export interface AiAnalytics {
  totalQuestions: number;
  answered: number;
  refused: number;
  lowConfidence: number;
  answerRate: number;
  avgResponseMs: number;
  avgConfidence: number;
  vectorStoreSize: number;
  popularQuestions: { question: string; count: number }[];
  failedQuestions: { question: string; count: number }[];
  lowConfidenceQuestions: { question: string; count: number }[];
  knowledgeGaps: { question: string; avgTopScore: number; timesAsked: number }[];
}

export function useAiAnalytics() {
  return useQuery({
    queryKey: qk.ai.analytics(),
    queryFn: async (): Promise<AiAnalytics> => {
      const w = await api.get<WireAiAnalyticsOverview>('ai/analytics');
      return {
        totalQuestions: w.total_questions,
        answered: w.answered,
        refused: w.refused,
        lowConfidence: w.low_confidence,
        answerRate: w.answer_rate,
        avgResponseMs: w.avg_response_ms,
        avgConfidence: w.avg_confidence,
        vectorStoreSize: w.vector_store_size,
        popularQuestions: w.popular_questions,
        failedQuestions: w.failed_questions,
        lowConfidenceQuestions: w.low_confidence_questions,
        knowledgeGaps: w.knowledge_gaps.map((g) => ({
          question: g.question,
          avgTopScore: g.avg_top_score,
          timesAsked: g.times_asked,
        })),
      };
    },
  });
}

export function useReindex() {
  return useMutation({
    mutationFn: () => api.post<WireReindexResult>('ai/reindex'),
  });
}
