import type { AiAnswer } from '@/api/hooks';
import type { AssistantAnswer, AssistantConfidence, AssistantSource } from '@/mocks';
import type { KnowledgeUnitType } from '@/types';

/**
 * Translate the real AI-engine answer (`AiAnswer` from the `/ai/ask` API) into
 * the `AssistantAnswer` shape the assistant UI already renders. This lets the
 * flagship assistant screen use the live Enterprise AI Engine — grounded answer,
 * confidence, cited sources, related content, and follow-ups — without touching
 * any of the presentational components.
 */

/** Map a 0–1 confidence score to the UI's three-band indicator. */
function toConfidenceBand(score: number, lowConfidence: boolean): AssistantConfidence {
  if (lowConfidence) return 'low';
  if (score >= 0.66) return 'high';
  if (score >= 0.4) return 'medium';
  return 'low';
}

/** Normalize a source's backend `type` to the UI's KnowledgeUnitType. */
function toUnitType(type: string): KnowledgeUnitType {
  switch (type) {
    case 'video':
      return 'video';
    case 'newsletter':
      return 'newsletter';
    case 'alert':
      return 'alert';
    default:
      return 'article';
  }
}

/**
 * Split the answer text into a lead summary + supporting paragraphs. The offline
 * engine returns a title line followed by content; we treat the first line as the
 * summary and the rest as paragraphs, preserving the engine's structure.
 */
function splitAnswer(text: string): { summary: string; paragraphs: string[] } {
  const blocks = text
    .split(/\n{2,}|\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (blocks.length === 0) return { summary: text.trim(), paragraphs: [] };
  const [first, ...rest] = blocks;
  return { summary: first ?? text.trim(), paragraphs: rest };
}

export function aiAnswerToAssistantAnswer(ai: AiAnswer): AssistantAnswer {
  const { summary, paragraphs } = splitAnswer(ai.answer);

  // The engine can cite several chunks of the *same* source (e.g. two passages
  // from one article), which arrive as separate entries sharing one id. Collapse
  // them to one chip per unique source so the "Sources used" list reads cleanly
  // and React keys stay unique. First occurrence wins (highest-scored citation).
  const seenSourceIds = new Set<string>();
  const sources: AssistantSource[] = ai.sources
    .filter((s) => {
      if (seenSourceIds.has(s.id)) return false;
      seenSourceIds.add(s.id);
      return true;
    })
    .map((s) => ({
      id: s.id,
      label: s.title,
      unitType: toUnitType(s.type),
      // Deep-link sources that are KB articles into the reader.
      ...(s.type === 'article' ? { articleId: s.id } : {}),
    }));

  return {
    summary: summary || 'Here’s what I found in the knowledge base.',
    paragraphs,
    confidence: toConfidenceBand(ai.confidence, ai.lowConfidence),
    sources,
    related: {
      articleIds: [...new Set(ai.relatedArticles.map((r) => r.id))],
      videoIds: [...new Set(ai.relatedVideos.map((r) => r.id))],
      alertIds: [],
    },
    followUps: ai.followups,
  };
}
