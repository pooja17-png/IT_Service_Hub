"""
Unified search + engagement (bookmarks, feedback, activity) HTTP tests.
"""

from __future__ import annotations

from tests.conftest import auth_headers


async def _publish_article(client, headers, title, summary=""):
    created = (
        await client.post(
            "/api/v1/knowledge",
            json={"title": title, "summary": summary or title, "body": title},
            headers=headers,
        )
    ).json()["data"]
    await client.post(
        f"/api/v1/knowledge/{created['id']}/publish", json={}, headers=headers
    )
    return created["id"]


async def test_unified_search_returns_only_published(client, content_admin, seeded_user):
    admin_headers = await auth_headers(client, content_admin)
    # One published, one draft.
    published_id = await _publish_article(client, admin_headers, "VPN troubleshooting")
    draft = (
        await client.post(
            "/api/v1/knowledge",
            json={"title": "VPN secret draft", "summary": "draft", "body": "x"},
            headers=admin_headers,
        )
    ).json()["data"]

    user_headers = await auth_headers(client, seeded_user)
    resp = await client.get("/api/v1/search?q=VPN", headers=user_headers)
    assert resp.status_code == 200
    data = resp.json()["data"]
    ids = [h["id"] for h in data["hits"]]
    assert published_id in ids
    assert draft["id"] not in ids  # draft never leaks
    assert data["mode"] == "lexical"  # AI-swappable seam is reported
    # Every hit carries the normalized unified shape.
    for hit in data["hits"]:
        assert hit["type"] in {"article", "video", "newsletter", "alert"}
        assert "score" in hit


async def test_search_records_history(client, content_admin, seeded_user):
    admin_headers = await auth_headers(client, content_admin)
    await _publish_article(client, admin_headers, "Password reset steps")

    user_headers = await auth_headers(client, seeded_user)
    await client.get("/api/v1/search?q=password", headers=user_headers)

    history = await client.get("/api/v1/search/history", headers=user_headers)
    assert history.status_code == 200
    queries = [h["query"] for h in history.json()["data"]["items"]]
    assert "password" in queries


async def test_scope_restricts_search(client, seeded_user):
    user_headers = await auth_headers(client, seeded_user)
    # Invalid scope value is rejected by the query-param pattern.
    bad = await client.get("/api/v1/search?q=x&scope=bogus", headers=user_headers)
    assert bad.status_code == 422


async def test_bookmark_create_list_and_dedupe(client, content_admin, seeded_user):
    admin_headers = await auth_headers(client, content_admin)
    article_id = await _publish_article(client, admin_headers, "Bookmark me")

    user_headers = await auth_headers(client, seeded_user)
    created = await client.post(
        "/api/v1/bookmarks",
        json={"content_type": "article", "content_id": article_id, "title": "Bookmark me"},
        headers=user_headers,
    )
    assert created.status_code == 201

    # Duplicate bookmark of the same unit is a conflict.
    dup = await client.post(
        "/api/v1/bookmarks",
        json={"content_type": "article", "content_id": article_id},
        headers=user_headers,
    )
    assert dup.status_code == 409

    listing = await client.get("/api/v1/bookmarks", headers=user_headers)
    assert listing.status_code == 200
    assert listing.json()["data"]["total"] == 1


async def test_feedback_submit_and_moderate(client, content_admin, seeded_user):
    admin_headers = await auth_headers(client, content_admin)
    article_id = await _publish_article(client, admin_headers, "Rate me")

    user_headers = await auth_headers(client, seeded_user)
    submit = await client.post(
        "/api/v1/feedback",
        json={"content_type": "article", "content_id": article_id, "rating": "helpful"},
        headers=user_headers,
    )
    assert submit.status_code == 201
    feedback_id = submit.json()["data"]["id"]

    # A plain user cannot list/moderate feedback.
    forbidden = await client.get("/api/v1/feedback", headers=user_headers)
    assert forbidden.status_code == 403

    # Admin can list and resolve.
    listing = await client.get("/api/v1/feedback", headers=admin_headers)
    assert listing.status_code == 200
    resolved = await client.post(
        f"/api/v1/feedback/{feedback_id}/resolve", headers=admin_headers
    )
    assert resolved.status_code == 200
    assert resolved.json()["data"]["resolved"] is True


async def test_activity_timeline_records_search_and_bookmark(client, content_admin, seeded_user):
    admin_headers = await auth_headers(client, content_admin)
    article_id = await _publish_article(client, admin_headers, "Track me")

    user_headers = await auth_headers(client, seeded_user)
    await client.get("/api/v1/search?q=track", headers=user_headers)
    await client.post(
        "/api/v1/bookmarks",
        json={"content_type": "article", "content_id": article_id},
        headers=user_headers,
    )

    timeline = await client.get("/api/v1/activity/me", headers=user_headers)
    assert timeline.status_code == 200
    kinds = {entry["activity_type"] for entry in timeline.json()["data"]["items"]}
    assert {"search", "bookmark"} <= kinds
