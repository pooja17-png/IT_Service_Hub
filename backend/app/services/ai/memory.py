"""
Conversation memory — persist turns and rehydrate recent context.

A multi-turn assistant needs to remember the conversation so follow-ups ("what
about on a Mac?") resolve against earlier turns. Memory here is durable (backed
by :class:`AIConversation` / :class:`AIMessage`) rather than in-process, so it
survives restarts and scales across workers — and doubles as the conversation
history the UI renders.

The service keeps two responsibilities narrow:

* **write** — append a user question and the assistant's grounded answer (the
  answer stored with its full response envelope so a conversation replays
  exactly as answered), and
* **read** — return the last ``memory_window`` turns as neutral
  :class:`LLMMessage` objects the provider can consume directly.

Only prior *text* is fed back as context — never prior citations or retrieved
chunks — so each turn is re-grounded against the live corpus and stale sources
can't leak forward.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.ai import AIConversation, AIMessage
from app.repositories.ai import AIConversationRepository
from app.services.ai.providers.base import LLMMessage

_TITLE_MAX = 120


class ConversationMemory:
    """Durable read/write access to a conversation's turns."""

    def __init__(self, session: AsyncSession) -> None:
        self._repo = AIConversationRepository(session)

    async def get_or_create(
        self, conversation_id: uuid.UUID | None, user_id: uuid.UUID | None, first_question: str
    ) -> AIConversation:
        """Load the referenced conversation, or start a new one titled from the
        first question. A conversation id that doesn't exist is treated as new."""
        if conversation_id is not None:
            existing = await self._repo.get(conversation_id)
            if existing is not None:
                return existing
        title = (first_question or "New conversation").strip()[:_TITLE_MAX] or "New conversation"
        return await self._repo.add(AIConversation(user_id=user_id, title=title))

    async def history(self, conversation_id: uuid.UUID) -> list[LLMMessage]:
        """Return recent turns as provider messages (chronological order).

        Bounded by ``settings.ai.memory_window`` so the prompt stays small and
        the newest, most relevant context dominates.
        """
        rows = await self._repo.recent_messages(
            conversation_id, settings.ai.memory_window
        )
        return [LLMMessage(role=m.role, content=m.content) for m in rows]

    async def record_user(self, conversation_id: uuid.UUID, question: str) -> AIMessage:
        return await self._repo.add_message(
            AIMessage(conversation_id=conversation_id, role="user", content=question)
        )

    async def record_assistant(
        self, conversation_id: uuid.UUID, answer: str, payload: dict[str, Any]
    ) -> AIMessage:
        """Store the assistant turn with its full response envelope."""
        return await self._repo.add_message(
            AIMessage(
                conversation_id=conversation_id,
                role="assistant",
                content=answer,
                payload=payload,
            )
        )
