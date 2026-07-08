"""
LLM provider protocol and value objects.

A provider is the narrow generation boundary: given a system instruction and a
conversation of messages, produce a completion. Everything RAG-specific —
retrieval, grounding, citation, confidence, refusal — lives above this layer in
the pipeline, so a provider stays a thin, swappable adapter around one vendor's
SDK. This is the exact mirror of the storage/email provider pattern already in
the codebase: application code depends only on :class:`LLMProvider`, never on a
concrete vendor client, so switching providers is a config change.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Protocol, runtime_checkable


@dataclass(frozen=True, slots=True)
class LLMMessage:
    """One turn handed to the provider. ``role`` is 'user' or 'assistant'."""

    role: str
    content: str


@dataclass(frozen=True, slots=True)
class LLMCompletion:
    """A provider's response plus light metadata for logging/analytics."""

    text: str
    #: The provider identifier that produced this (e.g. "gemini", "offline").
    provider: str
    #: The concrete model name, when the provider exposes one.
    model: str = ""
    #: Optional token accounting, when the SDK reports it.
    usage: dict[str, int] = field(default_factory=dict)


@runtime_checkable
class LLMProvider(Protocol):
    """The one method the engine needs: complete a grounded prompt."""

    @property
    def name(self) -> str:
        """Stable provider identifier used in logs and analytics."""
        ...

    async def complete(
        self,
        *,
        system: str,
        messages: list[LLMMessage],
        temperature: float,
        max_output_tokens: int,
    ) -> LLMCompletion:
        """Generate a completion for ``messages`` under the ``system`` instruction."""
        ...
