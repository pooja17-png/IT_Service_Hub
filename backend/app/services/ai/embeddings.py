"""
Embedding models — turn text into vectors for the semantic layer.

The engine depends only on the :class:`EmbeddingModel` protocol (embed one or
many texts to fixed-width vectors), so the embedding backend is swappable like
every other provider in this codebase.

Two implementations ship:

* :class:`SentenceTransformerEmbedder` — the real model
  (``sentence-transformers/all-MiniLM-L6-v2`` by default). Loaded **lazily** on
  first use so importing the app never blocks on a model download, and so a
  keyless/offline deployment that never calls the AI still starts instantly.

* :class:`HashingEmbedder` — a deterministic, dependency-free fallback used when
  the real model can't be loaded (no network, no weights cached — e.g. CI). It
  produces stable, unit-norm vectors of the configured dimension via feature
  hashing over word tokens. It is *not* semantically strong, but it is
  deterministic and self-consistent, which is exactly what ingestion, retrieval,
  and the test suite need to run end-to-end without external dependencies.

The factory (:func:`get_embedder`) selects the real model and transparently
falls back to hashing if it can't be constructed, logging which one is active.
"""

from __future__ import annotations

import hashlib
import logging
import re
from functools import lru_cache
from typing import Protocol, runtime_checkable

import numpy as np

from app.core.config import settings

logger = logging.getLogger(__name__)

_TOKEN = re.compile(r"[a-z0-9]+")


def _l2_normalize(vec: np.ndarray) -> np.ndarray:
    norm = np.linalg.norm(vec)
    if norm == 0:
        return vec
    return vec / norm


@runtime_checkable
class EmbeddingModel(Protocol):
    """The narrow contract the engine depends on: text → fixed-width vectors."""

    @property
    def dimension(self) -> int: ...

    def embed(self, text: str) -> list[float]: ...

    def embed_batch(self, texts: list[str]) -> list[list[float]]: ...


class HashingEmbedder:
    """Deterministic feature-hashing embedder — the offline/test fallback.

    Each lowercased word token is hashed to a bucket in ``[0, dimension)`` and
    accumulated (with a sign hash to reduce collisions), then the vector is
    L2-normalized. Identical text always yields an identical vector and similar
    texts share tokens, so cosine similarity is meaningful enough to exercise the
    full retrieval path — without any model weights or network.
    """

    def __init__(self, dimension: int) -> None:
        self._dimension = dimension

    @property
    def dimension(self) -> int:
        return self._dimension

    def embed(self, text: str) -> list[float]:
        vec = np.zeros(self._dimension, dtype=np.float32)
        for token in _TOKEN.findall(text.lower()):
            digest = hashlib.md5(token.encode("utf-8")).digest()  # noqa: S324 - not security
            bucket = int.from_bytes(digest[:4], "little") % self._dimension
            sign = 1.0 if digest[4] & 1 else -1.0
            vec[bucket] += sign
        return _l2_normalize(vec).tolist()

    def embed_batch(self, texts: list[str]) -> list[list[float]]:
        return [self.embed(t) for t in texts]


class SentenceTransformerEmbedder:
    """Sentence-Transformers embedder with lazy model loading."""

    def __init__(self, model_name: str, dimension: int) -> None:
        self._model_name = model_name
        self._dimension = dimension
        self._model = None  # loaded on first embed()

    @property
    def dimension(self) -> int:
        return self._dimension

    def _ensure_model(self):
        if self._model is None:
            from sentence_transformers import SentenceTransformer

            logger.info("Loading embedding model %s", self._model_name)
            self._model = SentenceTransformer(self._model_name)
        return self._model

    def embed(self, text: str) -> list[float]:
        return self.embed_batch([text])[0]

    def embed_batch(self, texts: list[str]) -> list[list[float]]:
        model = self._ensure_model()
        vectors = model.encode(
            texts, normalize_embeddings=True, convert_to_numpy=True
        )
        return [v.astype(np.float32).tolist() for v in vectors]


@lru_cache(maxsize=1)
def get_embedder() -> EmbeddingModel:
    """Return the process-wide embedder.

    Tries the configured Sentence-Transformers model and eagerly loads it so a
    failure (no network, no cached weights) is caught here and swapped for the
    deterministic hashing fallback — rather than surfacing mid-request. Either
    way the returned embedder honours ``settings.ai.embedding_dimension``.
    """
    dimension = settings.ai.embedding_dimension
    embedder = SentenceTransformerEmbedder(settings.ai.embedding_model, dimension)
    try:
        embedder._ensure_model()  # force load now so we can fall back cleanly
        # Trust the configured dimension; a mismatch would be a config error the
        # migration/column already pins, so we don't second-guess it here.
        logger.info("Embeddings: using SentenceTransformer '%s'", settings.ai.embedding_model)
        return embedder
    except Exception as exc:  # noqa: BLE001 - any load failure → deterministic fallback
        logger.warning(
            "Embeddings: could not load '%s' (%s); using deterministic hashing "
            "fallback. Retrieval quality will be reduced.",
            settings.ai.embedding_model,
            exc,
        )
        return HashingEmbedder(dimension)
