"""
Local-filesystem storage backend (the default, dev/on-prem).

Writes objects under ``settings.storage.local_path``. Keys are treated as
relative paths under that root; the backend refuses any key that would escape the
root (defence in depth — the service already generates safe keys). Retrieval URLs
point at the API's static file route, keeping the public URL shape identical to
what a cloud backend would return.
"""

from __future__ import annotations

from pathlib import Path

from app.core.errors import NotFoundError


class LocalStorageBackend:
    """Store objects on the local filesystem under a configured root."""

    def __init__(self, root: str, public_base_url: str, route_prefix: str) -> None:
        self._root = Path(root).resolve()
        self._root.mkdir(parents=True, exist_ok=True)
        self._public_base_url = public_base_url.rstrip("/")
        self._route_prefix = route_prefix.strip("/")

    def _resolve(self, key: str) -> Path:
        target = (self._root / key).resolve()
        # Guard against path traversal: the resolved path must stay under root.
        if not str(target).startswith(str(self._root)):
            raise ValueError("Invalid storage key (path traversal).")
        return target

    async def put(self, key: str, data: bytes, content_type: str) -> None:
        target = self._resolve(key)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)

    async def get(self, key: str) -> bytes:
        target = self._resolve(key)
        if not target.is_file():
            raise NotFoundError("The requested file does not exist.")
        return target.read_bytes()

    async def delete(self, key: str) -> None:
        target = self._resolve(key)
        target.unlink(missing_ok=True)

    def url_for(self, key: str) -> str:
        return f"{self._public_base_url}/{self._route_prefix}/{key}"
