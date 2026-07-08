"""
Offline extractive provider — the keyless/offline default generator.

When no LLM API key is configured (local dev, CI, or a deployment that hasn't
provisioned a provider yet), the engine still has to produce a *grounded* answer
so the full pipeline — retrieval, citation, confidence, refusal, memory,
analytics — runs end-to-end without network or cost. This provider does that by
**extractive summarization**: it reads the grounding context the pipeline already
placed in the prompt and stitches the most relevant sentences into an answer. It
never writes anything that isn't in the provided context, which makes it the
safest possible default for an anti-hallucination engine.

It is intentionally simple and deterministic (no randomness), so tests are
stable. The moment a real provider is configured, the factory selects it instead
— no call-site changes.
"""

from __future__ import annotations

import re

from app.services.ai.providers.base import LLMCompletion, LLMMessage

# The pipeline wraps grounding context between these markers in the final user
# message (see prompts.CONTEXT_BLOCK). The offline provider extracts from it.
_CONTEXT_OPEN = "<<<CONTEXT"
_CONTEXT_CLOSE = "CONTEXT>>>"
_QUESTION_OPEN = "<<<QUESTION"
_QUESTION_CLOSE = "QUESTION>>>"

_SENTENCE = re.compile(r"(?<=[.!?])\s+")
_WORD = re.compile(r"[a-z0-9]+")


def _tokens(text: str) -> set[str]:
    return set(_WORD.findall(text.lower()))


def _between(text: str, open_tag: str, close_tag: str) -> str:
    start = text.find(open_tag)
    end = text.find(close_tag)
    if start == -1 or end == -1 or end < start:
        return ""
    return text[start + len(open_tag) : end].strip()


class OfflineExtractiveProvider:
    """Compose a grounded answer by extracting relevant sentences from context."""

    name = "offline"
    model = "extractive-v1"

    async def complete(
        self,
        *,
        system: str,
        messages: list[LLMMessage],
        temperature: float,
        max_output_tokens: int,
    ) -> LLMCompletion:
        # The last user message carries both the question and the context block.
        last_user = next(
            (m.content for m in reversed(messages) if m.role == "user"), ""
        )
        context = _between(last_user, _CONTEXT_OPEN, _CONTEXT_CLOSE)
        question = _between(last_user, _QUESTION_OPEN, _QUESTION_CLOSE) or last_user

        if not context.strip():
            # No grounding at all → say so plainly. The pipeline's confidence
            # gate will already have caught this, but we never invent an answer.
            return LLMCompletion(
                text="I couldn't find any relevant information in the knowledge base "
                "to answer that.",
                provider=self.name,
                model=self.model,
            )

        answer = self._extract(question, context, max_output_tokens)
        return LLMCompletion(text=answer, provider=self.name, model=self.model)

    @staticmethod
    def _extract(question: str, context: str, max_output_tokens: int) -> str:
        """Rank context sentences by overlap with the question; keep the best few."""
        q_tokens = _tokens(question)
        # Strip the per-source "[n] Title:" prefixes the prompt adds so ranking
        # scores the prose, not the citation scaffolding.
        cleaned = re.sub(r"\[\d+\][^:\n]*:", " ", context)
        sentences = [s.strip() for s in _SENTENCE.split(cleaned) if len(s.strip()) > 20]
        if not sentences:
            sentences = [cleaned.strip()]

        scored: list[tuple[float, int, str]] = []
        for idx, sentence in enumerate(sentences):
            overlap = len(q_tokens & _tokens(sentence))
            # Small position prior: earlier context is usually the better match.
            score = overlap + (1.0 - idx / max(len(sentences), 1)) * 0.5
            scored.append((score, idx, sentence))

        scored.sort(key=lambda t: (-t[0], t[1]))
        # Keep top sentences, then restore original order for readable prose.
        # A rough char budget derived from the token cap keeps answers concise.
        char_budget = max(280, max_output_tokens * 4)
        chosen: list[tuple[int, str]] = []
        used = 0
        for score, idx, sentence in scored:
            if score <= 0 and chosen:
                break
            if used + len(sentence) > char_budget and chosen:
                break
            chosen.append((idx, sentence))
            used += len(sentence)
            if len(chosen) >= 4:
                break

        chosen.sort(key=lambda t: t[0])
        answer = " ".join(s for _, s in chosen).strip()
        return answer or context[:char_budget].strip()
