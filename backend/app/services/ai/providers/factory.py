"""
Provider factory — construct the LLM provider selected by configuration.

Selection is driven entirely by ``settings.ai``: the ``provider`` enum picks the
vendor, and that vendor's credentials decide whether it can actually run. This is
the single switch that fulfils the objective's headline requirement — *"switch
LLM providers through configuration"*.

Design choice: the factory is **fail-soft**. If the configured provider has no
usable credentials (or its SDK/construction fails), it logs a clear warning and
returns the :class:`OfflineExtractiveProvider` rather than raising. That keeps the
anti-hallucination guarantee intact (the offline provider only ever restates
retrieved context) and means the app boots and serves grounded answers in any
environment — while a correctly-configured deployment gets the real provider.

Gemini is the initial implemented provider (per the AI stack). The other enum
values are declared, explicit extension points: selecting one that isn't wired
yet degrades to offline with a warning naming the gap, exactly like the storage
layer's not-yet-implemented cloud backends.
"""

from __future__ import annotations

import logging
from functools import lru_cache

from app.core.config import settings
from app.core.settings.enums import AIProvider
from app.services.ai.providers.base import LLMProvider
from app.services.ai.providers.gemini import GeminiProvider
from app.services.ai.providers.offline import OfflineExtractiveProvider

logger = logging.getLogger(__name__)


def _build_provider() -> LLMProvider:
    ai = settings.ai

    if not ai.active_credentials_present():
        logger.warning(
            "AI provider '%s' selected but no credentials configured; using the "
            "offline extractive provider (grounded, no external calls).",
            ai.provider.value,
        )
        return OfflineExtractiveProvider()

    try:
        match ai.provider:
            case AIProvider.GEMINI:
                return GeminiProvider(ai.gemini_api_key, ai.gemini_model)
            case _:
                logger.warning(
                    "AI provider '%s' is configured but not yet implemented; "
                    "using the offline extractive provider. Implement its adapter "
                    "under app/services/ai/providers/ to enable it.",
                    ai.provider.value,
                )
                return OfflineExtractiveProvider()
    except Exception as exc:  # noqa: BLE001 - construction failure → safe fallback
        logger.warning(
            "Failed to construct AI provider '%s' (%s); using the offline "
            "extractive provider.",
            ai.provider.value,
            exc,
        )
        return OfflineExtractiveProvider()


@lru_cache(maxsize=1)
def get_llm_provider() -> LLMProvider:
    """Return the process-wide LLM provider chosen by configuration."""
    provider = _build_provider()
    logger.info("AI engine LLM provider: %s", provider.name)
    return provider
