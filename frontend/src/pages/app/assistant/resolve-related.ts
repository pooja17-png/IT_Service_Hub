import { mockAlerts, mockArticles, mockVideos } from '@/mocks';
import type { AssistantRelated } from '@/mocks';
import type { ITAlert, KnowledgeArticle, TrainingVideo } from '@/types';

/**
 * Resolve an answer's related-id lists into full knowledge units against the
 * mock corpus. Kept pure and separate so the answer card stays presentation-only
 * — the same contract the real retrieval layer will satisfy later (§16).
 * Published-only articles are surfaced (drafts never reach the assistant, §11.2).
 */
export interface ResolvedRelated {
  articles: KnowledgeArticle[];
  videos: TrainingVideo[];
  alerts: ITAlert[];
}

export function resolveRelated(related: AssistantRelated): ResolvedRelated {
  const byId = <T extends { id: string }>(source: readonly T[], ids: readonly string[]): T[] =>
    ids.map((id) => source.find((item) => item.id === id)).filter((v): v is T => Boolean(v));

  return {
    articles: byId<KnowledgeArticle>(mockArticles, related.articleIds).filter(
      (a) => a.governance.status === 'published',
    ),
    videos: byId<TrainingVideo>(mockVideos, related.videoIds),
    alerts: byId<ITAlert>(mockAlerts, related.alertIds),
  };
}

/** Flatten an answer to plain text for the Copy Answer action. */
export function answerToPlainText(summary: string, paragraphs: readonly string[], steps?: readonly string[]): string {
  const parts = [summary, ...paragraphs];
  if (steps?.length) {
    parts.push(...steps.map((step, i) => `${i + 1}. ${step}`));
  }
  return parts.join('\n\n');
}
