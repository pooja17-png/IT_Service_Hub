"""
Document chunking — split source text into embedding-sized, overlapping windows.

Retrieval quality hinges on chunk shape: too large and a chunk dilutes the
signal (and the citation quotes a whole page); too small and it loses the context
a sentence needs. This module produces character-bounded chunks that prefer to
break on natural boundaries (paragraph → sentence) and carry a configurable
overlap so a fact spanning a boundary still lands wholly inside at least one
chunk.

It is pure and dependency-free (text in, chunks out) so it is trivial to unit
test and reuse. Sizes come from ``settings.ai`` but can be overridden per call.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.core.config import settings

# Split points, tried coarsest-first: blank line (paragraph), then newline, then
# sentence end. Whitespace splitting is the last resort inside an oversize span.
_PARAGRAPH = re.compile(r"\n\s*\n")
_SENTENCE = re.compile(r"(?<=[.!?])\s+")
_WHITESPACE = re.compile(r"\s+")


@dataclass(frozen=True, slots=True)
class TextChunk:
    """One chunk of source text plus its ordinal position in the document."""

    index: int
    text: str


def _normalize(text: str) -> str:
    """Collapse trailing whitespace on lines and trim; keep paragraph breaks."""
    lines = [line.rstrip() for line in text.replace("\r\n", "\n").split("\n")]
    return "\n".join(lines).strip()


def _split_units(text: str) -> list[str]:
    """Break text into the smallest natural units we'll pack into chunks.

    Paragraphs first, then sentences within a long paragraph. A single unit may
    still exceed the chunk size (one very long sentence); the packer hard-splits
    those on whitespace as a last resort so no chunk blows the size budget.
    """
    units: list[str] = []
    for para in _PARAGRAPH.split(text):
        para = para.strip()
        if not para:
            continue
        for sentence in _SENTENCE.split(para):
            sentence = sentence.strip()
            if sentence:
                units.append(sentence)
    return units


def chunk_text(
    text: str,
    *,
    chunk_size: int | None = None,
    overlap: int | None = None,
) -> list[TextChunk]:
    """Split ``text`` into overlapping, size-bounded chunks.

    Units (sentences) are greedily packed until adding the next would exceed
    ``chunk_size``; the packer then starts a new chunk seeded with a tail of the
    previous one (~``overlap`` characters) so cross-boundary context is preserved.
    Returns an empty list for blank input.
    """
    size = chunk_size or settings.ai.chunk_size
    over = overlap if overlap is not None else settings.ai.chunk_overlap
    over = max(0, min(over, size - 1))

    normalized = _normalize(text)
    if not normalized:
        return []

    units = _split_units(normalized)
    # Hard-split any single unit that alone exceeds the budget.
    bounded: list[str] = []
    for unit in units:
        if len(unit) <= size:
            bounded.append(unit)
            continue
        words = _WHITESPACE.split(unit)
        current = ""
        for word in words:
            candidate = f"{current} {word}".strip()
            if len(candidate) > size and current:
                bounded.append(current)
                current = word
            else:
                current = candidate
        if current:
            bounded.append(current)

    chunks: list[str] = []
    current = ""
    for unit in bounded:
        candidate = f"{current} {unit}".strip()
        if len(candidate) > size and current:
            chunks.append(current)
            # Seed the next chunk with the overlapping tail of this one.
            tail = current[-over:] if over else ""
            current = f"{tail} {unit}".strip() if tail else unit
        else:
            current = candidate
    if current:
        chunks.append(current)

    return [TextChunk(index=i, text=c) for i, c in enumerate(chunks)]
