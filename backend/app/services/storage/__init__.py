"""
Pluggable file-storage layer.

File upload is a cross-cutting capability many modules need (article
attachments, video source files, newsletter covers). Following the same
provider pattern as AI/email in the config, the storage backend is chosen by
``settings.storage.provider`` — application code depends only on the
:class:`StorageBackend` protocol and the :class:`StorageService`, never on a
concrete backend. Switching from local disk to S3/Azure/GCS is a config change
plus one backend class, with no call-site edits.

Only the **local** backend is implemented in this sprint (the default); the
cloud backends are declared as a clear extension point. The service enforces the
cross-cutting concerns that must not vary by backend — size limits, content-type
allow-listing, and safe, collision-free key generation.
"""

from app.services.storage.base import (
    StorageBackend,
    StoredFile,
)
from app.services.storage.service import StorageService, get_storage_service

__all__ = [
    "StorageBackend",
    "StoredFile",
    "StorageService",
    "get_storage_service",
]
