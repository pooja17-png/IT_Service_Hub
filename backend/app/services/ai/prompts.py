"""
Prompt templates — the grounding contract given to the LLM.

Every generation the engine performs is *grounded*: the model is instructed, in
the strongest possible terms, to answer **only** from the provided context and to
say it doesn't know otherwise. This is the prompt-side half of the
anti-hallucination guarantee (the retrieval floor and confidence gate are the
other half). Templates live here, in one place, so the safety instruction can't
drift between call sites.

The grounding context is wrapped in explicit ``<<<CONTEXT … CONTEXT>>>`` and
``<<<QUESTION … QUESTION>>>`` markers. Real LLMs read these as structure; the
offline extractive provider parses them to know exactly what it may quote — so
the same prompt drives both paths identically.
"""

from __future__ import annotations

from dataclasses import dataclass

from app.services.ai.retriever import RetrievedChunk

# The system instruction. Deliberately strict and closed-domain.
SYSTEM_PROMPT = (
    "You are the IT Service Hub assistant. You answer employees' IT questions "
    "using ONLY the enterprise knowledge provided to you as context.\n\n"
    "Rules you must never break:\n"
    "1. Use ONLY facts found in the provided context. Never use outside or prior "
    "knowledge.\n"
    "2. If the context does not contain the answer, reply exactly: "
    "\"I don't have enough information in the knowledge base to answer that.\" "
    "Do not guess, speculate, or invent.\n"
    "3. Cite the sources you used by their bracketed number, e.g. [1], [2].\n"
    "4. Be concise, accurate, and practical. Prefer steps and specifics from the "
    "context over generalities.\n"
    "5. You are not a general-purpose chatbot. Decline questions unrelated to the "
    "enterprise IT knowledge base."
)

_CONTEXT_OPEN = "<<<CONTEXT"
_CONTEXT_CLOSE = "CONTEXT>>>"
_QUESTION_OPEN = "<<<QUESTION"
_QUESTION_CLOSE = "QUESTION>>>"


@dataclass(frozen=True, slots=True)
class GroundedPrompt:
    """The rendered user message plus the ordered chunks it grounds on.

    The ordering of ``chunks`` defines the citation numbering ([1], [2], …), so
    the pipeline reuses this exact list when building the response's sources.
    """

    user_message: str
    chunks: list[RetrievedChunk]


def render_context(chunks: list[RetrievedChunk]) -> str:
    """Render retrieved chunks as a numbered, citable context block."""
    lines: list[str] = []
    for i, chunk in enumerate(chunks, start=1):
        title = chunk.source_title or chunk.source_type.capitalize()
        loc = f" @ {chunk.locator}s" if chunk.locator else ""
        lines.append(f"[{i}] {title}{loc}: {chunk.content}")
    return "\n\n".join(lines)


def build_grounded_prompt(
    question: str, chunks: list[RetrievedChunk]
) -> GroundedPrompt:
    """Compose the grounded user message from the question and its context."""
    context = render_context(chunks)
    user_message = (
        f"{_CONTEXT_OPEN}\n{context}\n{_CONTEXT_CLOSE}\n\n"
        f"{_QUESTION_OPEN}\n{question}\n{_QUESTION_CLOSE}\n\n"
        "Answer the question using only the context above. Cite sources like [1]. "
        "If the context is insufficient, say you don't have enough information."
    )
    return GroundedPrompt(user_message=user_message, chunks=chunks)


# --- Follow-up suggestion prompt (used only when a real LLM is configured) ----
FOLLOWUP_SYSTEM_PROMPT = (
    "You suggest short follow-up questions a user might ask next, based strictly "
    "on the provided knowledge-base context. Return 3 concise questions, one per "
    "line, no numbering. Only suggest questions the context could actually answer."
)


def build_followup_prompt(question: str, chunks: list[RetrievedChunk]) -> str:
    context = render_context(chunks)
    return (
        f"{_CONTEXT_OPEN}\n{context}\n{_CONTEXT_CLOSE}\n\n"
        f"The user just asked: {question}\n\n"
        "Suggest 3 relevant follow-up questions grounded in the context."
    )
