"""Video transcript search + storage-service validation tests."""

from __future__ import annotations

import pytest

from app.core.errors import ValidationAppError
from app.services.storage.service import StorageService
from tests.conftest import auth_headers


class _MemoryBackend:
    """In-memory storage backend for unit-testing the service policy layer."""

    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}

    async def put(self, key: str, data: bytes, content_type: str) -> None:
        self.objects[key] = data

    async def get(self, key: str) -> bytes:
        return self.objects[key]

    async def delete(self, key: str) -> None:
        self.objects.pop(key, None)

    def url_for(self, key: str) -> str:
        return f"memory://{key}"


async def test_storage_rejects_unsupported_type():
    service = StorageService(_MemoryBackend())
    with pytest.raises(ValidationAppError):
        await service.save(
            data=b"data", filename="x.exe", content_type="application/x-msdownload"
        )


async def test_storage_saves_with_safe_key():
    backend = _MemoryBackend()
    service = StorageService(backend)
    stored = await service.save(
        data=b"hello", filename="../../etc/passwd.png", content_type="image/png"
    )
    # The generated key is namespaced and path-free (no traversal).
    assert stored.key.startswith("uploads/")
    assert ".." not in stored.key
    assert stored.size == 5


async def test_video_transcript_search(client, content_admin, seeded_user):
    admin_headers = await auth_headers(client, content_admin)
    created = await client.post(
        "/api/v1/videos",
        json={
            "title": "Configuring the VPN client",
            "summary": "A walkthrough.",
            "duration_seconds": 300,
            "transcript": [
                {"start_seconds": 0, "text": "Welcome to the VPN setup guide"},
                {"start_seconds": 30, "text": "Now enter your certificate password"},
            ],
        },
        headers=admin_headers,
    )
    assert created.status_code == 201
    video_id = created.json()["data"]["id"]
    await client.post(f"/api/v1/videos/{video_id}/publish", json={}, headers=admin_headers)

    # A term that only appears in the transcript still finds the video.
    user_headers = await auth_headers(client, seeded_user)
    resp = await client.get("/api/v1/search?q=certificate", headers=user_headers)
    hits = resp.json()["data"]["hits"]
    video_hits = [h for h in hits if h["id"] == video_id and h["type"] == "video"]
    assert video_hits, "transcript match should surface the video"
    assert video_hits[0]["highlight"] is not None
