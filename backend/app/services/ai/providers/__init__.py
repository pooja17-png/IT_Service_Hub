"""
Pluggable LLM providers.

Application code depends only on the :class:`LLMProvider` protocol and obtains a
concrete provider from :func:`get_llm_provider`, which reads
``settings.ai.provider``. Switching vendors is a configuration change; adding one
is a single adapter class plus a ``case`` in the factory. Gemini is the initial
implemented provider; the offline extractive provider is the keyless/offline
default that keeps the engine grounded and testable everywhere.
"""

from app.services.ai.providers.base import (
    LLMCompletion,
    LLMMessage,
    LLMProvider,
)
from app.services.ai.providers.factory import get_llm_provider
from app.services.ai.providers.gemini import GeminiProvider
from app.services.ai.providers.offline import OfflineExtractiveProvider

__all__ = [
    "LLMProvider",
    "LLMMessage",
    "LLMCompletion",
    "GeminiProvider",
    "OfflineExtractiveProvider",
    "get_llm_provider",
]
