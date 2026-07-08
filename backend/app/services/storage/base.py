"""
Storage backend protocol and value objects.

A backend is the narrow persistence boundary: given raw bytes and a key, put/get/
delete them. Everything policy-related (limits, allowed types, key derivation)
lives in :class:`app.services.storage.service.StorageService` so it holds
uniformly across backends.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol, runtime_checkable


@dataclass(frozen=True, slots=True)
class StoredFile:
    """Metadata describing a persisted object, returned to callers to store on
    the owning row (e.g. an article attachment record)."""

    key: str
    filename: str
    content_type: str
    size: int
    url: str


@runtime_checkable
class StorageBackend(Protocol):
    """The minimal put/get/delete contract every backend implements."""

    async def put(self, key: str, data: bytes, content_type: str) -> None: ...

    async def get(self, key: str) -> bytes: ...

    async def delete(self, key: str) -> None: ...

    def url_for(self, key: str) -> str:
        """A retrievable URL/reference for the stored object."""
        ...
