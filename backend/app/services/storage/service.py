"""
Storage service — the policy layer over the storage backend.

Enforces the cross-cutting rules that must hold regardless of where bytes land:

* **Size limit** — rejects oversize uploads (config-driven).
* **Content-type allow-listing** — only permitted MIME types are accepted.
* **Safe key generation** — a random UUID prefix + sanitized original name, so
  two users uploading ``report.pdf`` never collide and no user-controlled string
  is trusted as a path.

Backend selection is config-driven (``settings.storage.provider``); today only
LOCAL is wired, and the cloud providers raise a clear "not configured" error so
the extension point is explicit rather than silently broken.
"""

from __future__ import annotations

import re
import uuid
from functools import lru_cache

from app.core.config import settings
from app.core.errors import BadRequestError, ValidationAppError
from app.core.settings.enums import StorageProvider
from app.schemas.common import ErrorDetail
from app.services.storage.base import StorageBackend, StoredFile
from app.services.storage.local import LocalStorageBackend

# Route under which the local backend serves objects; must match the static mount.
_LOCAL_ROUTE_PREFIX = "files"

# Conservative default allow-list covering the content the modules accept:
# documents (KB attachments, newsletters), images (covers/thumbnails), and video.
_DEFAULT_ALLOWED_TYPES: frozenset[str] = frozenset(
    {
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "text/plain",
        "text/markdown",
        "text/vtt",  # video transcripts (WebVTT)
        "video/mp4",
        "video/webm",
    }
)

# 50 MB default ceiling. Video-heavy deployments raise this via config later; kept
# here as a single named constant rather than a magic number at the call site.
_MAX_UPLOAD_BYTES = 50 * 1024 * 1024

_UNSAFE_NAME = re.compile(r"[^A-Za-z0-9._-]+")


def _sanitize_filename(name: str) -> str:
    """Reduce an arbitrary client filename to a safe, path-free token."""
    cleaned = _UNSAFE_NAME.sub("-", name.strip()).strip("-._")
    return cleaned or "file"


class StorageService:
    """Validate and persist uploads through the configured backend."""

    def __init__(
        self,
        backend: StorageBackend,
        *,
        allowed_types: frozenset[str] = _DEFAULT_ALLOWED_TYPES,
        max_bytes: int = _MAX_UPLOAD_BYTES,
    ) -> None:
        self._backend = backend
        self._allowed_types = allowed_types
        self._max_bytes = max_bytes

    async def save(
        self,
        *,
        data: bytes,
        filename: str,
        content_type: str | None,
        namespace: str = "uploads",
    ) -> StoredFile:
        """Validate then persist an upload, returning its stored metadata.

        ``namespace`` groups objects by owning module (e.g. ``videos``,
        ``articles``) so the storage tree is browsable and lifecycle policies can
        be applied per prefix later.
        """
        if not data:
            raise BadRequestError("Uploaded file is empty.")
        if len(data) > self._max_bytes:
            raise ValidationAppError(
                "File exceeds the maximum allowed size.",
                details=[
                    ErrorDetail(
                        field="file",
                        message=f"Maximum size is {self._max_bytes // (1024 * 1024)} MB.",
                    )
                ],
            )
        ctype = (content_type or "application/octet-stream").split(";")[0].strip()
        if ctype not in self._allowed_types:
            raise ValidationAppError(
                "Unsupported file type.",
                details=[ErrorDetail(field="file", message=f"'{ctype}' is not allowed.")],
            )

        safe_name = _sanitize_filename(filename)
        key = f"{namespace}/{uuid.uuid4().hex}-{safe_name}"
        await self._backend.put(key, data, ctype)
        return StoredFile(
            key=key,
            filename=safe_name,
            content_type=ctype,
            size=len(data),
            url=self._backend.url_for(key),
        )

    async def load(self, key: str) -> bytes:
        return await self._backend.get(key)

    async def remove(self, key: str) -> None:
        await self._backend.delete(key)


def _build_backend() -> StorageBackend:
    """Construct the backend selected by configuration.

    Cloud backends are declared as an explicit, not-yet-implemented extension
    point: selecting one without an implementation fails loudly at startup rather
    than corrupting uploads at runtime.
    """
    provider = settings.storage.provider
    if provider in (StorageProvider.LOCAL, StorageProvider.NETWORK):
        root = (
            settings.storage.network_path
            if provider is StorageProvider.NETWORK and settings.storage.network_path
            else settings.storage.local_path
        )
        return LocalStorageBackend(
            root=root,
            public_base_url=settings.api.public_base_url,
            route_prefix=_LOCAL_ROUTE_PREFIX,
        )
    raise NotImplementedError(
        f"Storage provider '{provider.value}' is configured but not yet "
        "implemented. Set STORAGE__PROVIDER=local or add its backend."
    )


@lru_cache(maxsize=1)
def get_storage_service() -> StorageService:
    """Cached, process-wide storage service bound to the configured backend."""
    return StorageService(_build_backend())
