"""
Enterprise AI Engine.

A closed-domain, retrieval-augmented question-answering layer that answers ONLY
from the enterprise knowledge corpus — no open-domain chat, no hallucinations.

Architecture (each concern is one module, swappable in isolation):

    ingestion  → chunking → embeddings → vector store   (build the knowledge)
    retriever  → prompts   → providers  → graph          (answer from it)
    memory     → service   → analytics                   (converse & measure)

Provider abstraction is the headline capability: the LLM provider is chosen by
``settings.ai.provider`` (Gemini is the initial provider; an offline extractive
provider keeps the engine grounded and testable with no key), and the embedding
model and vector backend are equally pluggable — so the whole engine switches
LLM providers through configuration alone.

Public surface: :class:`AIService` (ask a grounded question),
:class:`IngestionService` (build/refresh the vector store), and
:class:`AIAnalyticsService` (admin insight).
"""

from app.services.ai.analytics import AIAnalyticsService
from app.services.ai.ingestion import IngestionService
from app.services.ai.providers import LLMProvider, get_llm_provider
from app.services.ai.service import AIService

__all__ = [
    "AIService",
    "IngestionService",
    "AIAnalyticsService",
    "LLMProvider",
    "get_llm_provider",
]
