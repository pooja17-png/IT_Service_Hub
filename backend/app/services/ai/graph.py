"""
RAG pipeline as a LangGraph state machine.

The engine's control flow is expressed as an explicit graph so each concern is an
isolated, inspectable node and the anti-hallucination policy is a *structural*
property of the flow rather than a scattered set of ``if`` checks:

    retrieve → grade ──(insufficient)──▶ refuse ─┐
                   └──(sufficient)──▶ generate → cite → followups ─┤
                                                                   ▼
                                                                 (end)

* **retrieve** — semantic search for grounding chunks.
* **grade** — decide whether the retrieved evidence is strong enough to answer.
  This is the gate: if the best score / coverage is too weak, we route to
  *refuse* and never call the LLM, so the model is never given the chance to
  make something up.
* **generate** — call the configured LLM provider with the grounded prompt.
* **cite** — turn the chunks the answer used into structured citations and
  compute the final confidence.
* **refuse** — produce the low-confidence response (no answer invented; related
  resources + ticket offer supplied by the service layer).
* **followups** — suggest grounded next questions.

LangGraph owns sequencing and the one conditional edge; the nodes hold the logic.
The graph is compiled once and reused. Nodes are async and call the injected
retriever / provider, so the same graph runs against any provider and either
vector backend.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from app.core.config import settings
from app.services.ai.prompts import (
    FOLLOWUP_SYSTEM_PROMPT,
    SYSTEM_PROMPT,
    build_followup_prompt,
    build_grounded_prompt,
)
from app.services.ai.providers.base import LLMMessage, LLMProvider
from app.services.ai.retriever import RetrievedChunk, Retriever

logger = logging.getLogger(__name__)

_REFUSAL_MARKERS = (
    "don't have enough information",
    "do not have enough information",
    "couldn't find any relevant information",
    "could not find any relevant information",
)
_CITATION_REF = re.compile(r"\[(\d+)\]")


@dataclass(slots=True)
class Citation:
    """A structured source reference attached to an answer."""

    ref: int
    source_type: str
    source_id: str
    title: str
    locator: str | None
    score: float
    snippet: str


@dataclass(slots=True)
class RAGResult:
    """The pipeline's output — everything the AI response envelope needs."""

    answer: str
    confidence: float
    answered: bool
    low_confidence: bool
    citations: list[Citation] = field(default_factory=list)
    chunks: list[RetrievedChunk] = field(default_factory=list)
    followups: list[str] = field(default_factory=list)
    top_score: float = 0.0
    provider: str = ""


class _State(TypedDict, total=False):
    """Mutable state threaded through the graph nodes."""

    question: str
    history: list[LLMMessage]
    source_types: list[str] | None
    chunks: list[RetrievedChunk]
    sufficient: bool
    answer: str
    provider: str
    citations: list[Citation]
    confidence: float
    followups: list[str]


def _mean(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


class RAGPipeline:
    """Compile and run the retrieve→grade→generate→cite→followups graph."""

    def __init__(self, retriever: Retriever, provider: LLMProvider) -> None:
        self._retriever = retriever
        self._provider = provider
        self._graph = self._build()

    # --- graph wiring -------------------------------------------------------
    def _build(self):
        graph = StateGraph(_State)
        graph.add_node("retrieve", self._retrieve)
        graph.add_node("grade", self._grade)
        graph.add_node("generate", self._generate)
        graph.add_node("cite", self._cite)
        graph.add_node("refuse", self._refuse)
        graph.add_node("followups", self._followups)

        graph.add_edge(START, "retrieve")
        graph.add_edge("retrieve", "grade")
        graph.add_conditional_edges(
            "grade",
            lambda s: "generate" if s.get("sufficient") else "refuse",
            {"generate": "generate", "refuse": "refuse"},
        )
        graph.add_edge("generate", "cite")
        graph.add_edge("cite", "followups")
        graph.add_edge("followups", END)
        graph.add_edge("refuse", END)
        return graph.compile()

    # --- nodes --------------------------------------------------------------
    async def _retrieve(self, state: _State) -> _State:
        chunks = await self._retriever.retrieve(
            state["question"], source_types=state.get("source_types")
        )
        return {"chunks": chunks}

    async def _grade(self, state: _State) -> _State:
        """Gate: is the retrieved evidence strong enough to attempt an answer?

        Requires at least one chunk clearing the retrieval floor and a best score
        at or above the confidence threshold. Weak/empty retrieval routes to
        refusal — the LLM is never invoked on thin evidence.
        """
        chunks = state.get("chunks", [])
        top = chunks[0].score if chunks else 0.0
        sufficient = bool(chunks) and top >= settings.ai.min_confidence
        return {"sufficient": sufficient}

    async def _generate(self, state: _State) -> _State:
        prompt = build_grounded_prompt(state["question"], state["chunks"])
        messages = list(state.get("history", []))
        messages.append(LLMMessage(role="user", content=prompt.user_message))
        completion = await self._provider.complete(
            system=SYSTEM_PROMPT,
            messages=messages,
            temperature=settings.ai.temperature,
            max_output_tokens=settings.ai.max_output_tokens,
        )
        return {"answer": completion.text.strip(), "provider": completion.provider}

    async def _cite(self, state: _State) -> _State:
        """Attach citations and compute confidence.

        If the model explicitly declined (its refusal marker), we honour that and
        emit no citations regardless of retrieval — never dress a non-answer up
        with sources. Otherwise we cite the chunks the answer referenced ([n]),
        falling back to all retrieved chunks when the model didn't number them.
        """
        answer = state.get("answer", "")
        chunks = state.get("chunks", [])
        if self._is_refusal(answer):
            return {"citations": [], "confidence": 0.0}

        referenced = {int(n) for n in _CITATION_REF.findall(answer)}
        citations: list[Citation] = []
        for i, chunk in enumerate(chunks, start=1):
            if referenced and i not in referenced:
                continue
            citations.append(
                Citation(
                    ref=i,
                    source_type=chunk.source_type,
                    source_id=chunk.source_id,
                    title=chunk.source_title,
                    locator=chunk.locator,
                    score=chunk.score,
                    snippet=chunk.content[:240],
                )
            )
        if not citations:  # answer didn't number sources → cite what grounded it
            citations = [
                Citation(
                    ref=i,
                    source_type=c.source_type,
                    source_id=c.source_id,
                    title=c.source_title,
                    locator=c.locator,
                    score=c.score,
                    snippet=c.content[:240],
                )
                for i, c in enumerate(chunks, start=1)
            ]
        confidence = self._confidence(chunks, len(citations))
        return {"citations": citations, "confidence": confidence}

    async def _refuse(self, state: _State) -> _State:
        chunks = state.get("chunks", [])
        # Report the best (still-weak) retrieval score as the confidence so
        # analytics can distinguish "nothing found" from "found but below bar".
        confidence = chunks[0].score if chunks else 0.0
        return {
            "answer": (
                "I don't have enough information in the knowledge base to answer "
                "that reliably."
            ),
            "provider": getattr(self._provider, "name", ""),
            "citations": [],
            "confidence": confidence,
        }

    async def _followups(self, state: _State) -> _State:
        """Suggest grounded follow-ups. Uses the LLM when it's a real provider;
        otherwise derives lightweight suggestions from the source titles so the
        offline path still returns useful next steps."""
        chunks = state.get("chunks", [])
        if not chunks:
            return {"followups": []}
        provider_name = getattr(self._provider, "name", "")
        if provider_name in ("", "offline"):
            return {"followups": self._heuristic_followups(chunks)}
        try:
            completion = await self._provider.complete(
                system=FOLLOWUP_SYSTEM_PROMPT,
                messages=[
                    LLMMessage(
                        role="user",
                        content=build_followup_prompt(state["question"], chunks),
                    )
                ],
                temperature=0.4,
                max_output_tokens=128,
            )
            lines = [
                ln.strip(" -•\t")
                for ln in completion.text.splitlines()
                if ln.strip()
            ]
            return {"followups": lines[:3]}
        except Exception as exc:  # noqa: BLE001 - followups are best-effort
            logger.warning("Follow-up generation failed (%s); using heuristics.", exc)
            return {"followups": self._heuristic_followups(chunks)}

    # --- helpers ------------------------------------------------------------
    @staticmethod
    def _is_refusal(answer: str) -> bool:
        low = answer.lower()
        return any(marker in low for marker in _REFUSAL_MARKERS)

    @staticmethod
    def _confidence(chunks: list[RetrievedChunk], n_citations: int) -> float:
        """Blend retrieval quality into a final confidence in [0, 1].

        Weighted toward the best match (does the corpus clearly contain this?) and
        the mean of the top matches (is the evidence corroborated?), with a small
        bonus for multiple citing sources. Kept transparent and monotonic so the
        confidence a user sees tracks the evidence behind it.
        """
        if not chunks:
            return 0.0
        top = chunks[0].score
        mean_top = _mean([c.score for c in chunks[:3]])
        corroboration = min(n_citations, 3) / 3.0
        score = 0.6 * top + 0.3 * mean_top + 0.1 * corroboration
        return round(min(score, 0.99), 3)

    @staticmethod
    def _heuristic_followups(chunks: list[RetrievedChunk]) -> list[str]:
        seen: list[str] = []
        for chunk in chunks:
            title = (chunk.source_title or "").strip()
            if title and title not in seen:
                seen.append(title)
            if len(seen) >= 3:
                break
        return [f"Tell me more about {title}." for title in seen]

    # --- entry point --------------------------------------------------------
    async def run(
        self,
        question: str,
        *,
        history: list[LLMMessage] | None = None,
        source_types: list[str] | None = None,
    ) -> RAGResult:
        state: _State = await self._graph.ainvoke(
            {
                "question": question,
                "history": history or [],
                "source_types": source_types,
            }
        )
        chunks = state.get("chunks", [])
        answer = state.get("answer", "")
        confidence = state.get("confidence", 0.0)
        answered = not self._is_refusal(answer) and bool(state.get("citations"))
        low_confidence = answered and confidence < settings.ai.min_confidence
        return RAGResult(
            answer=answer,
            confidence=confidence,
            answered=answered,
            low_confidence=low_confidence,
            citations=state.get("citations", []),
            chunks=chunks,
            followups=state.get("followups", []),
            top_score=chunks[0].score if chunks else 0.0,
            provider=state.get("provider", getattr(self._provider, "name", "")),
        )
