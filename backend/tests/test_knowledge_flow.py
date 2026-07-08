"""
Knowledge Base module — end-to-end HTTP tests.

Exercises the full content-management surface generically (the same code path all
four content types share): create → draft-invisible-to-browse → publish →
browse-visible → version history → archive → soft-delete, plus authorization,
pagination, search, and filtering.
"""

from __future__ import annotations

from tests.conftest import auth_headers


async def _create_article(client, headers, **overrides):
    payload = {
        "title": overrides.get("title", "Reset your VPN password"),
        "summary": overrides.get("summary", "How to reset the corporate VPN password."),
        "body": overrides.get("body", "Step 1: open the portal..."),
        "tag_slugs": overrides.get("tag_slugs", ["vpn", "howto"]),
    }
    return await client.post("/api/v1/knowledge", json=payload, headers=headers)


async def test_create_requires_content_permission(client, seeded_user):
    """A plain user (no content:manage) cannot create articles."""
    headers = await auth_headers(client, seeded_user)
    resp = await _create_article(client, headers)
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "permission_denied"


async def test_create_article_starts_as_draft(client, content_admin):
    headers = await auth_headers(client, content_admin)
    resp = await _create_article(client, headers)
    assert resp.status_code == 201
    data = resp.json()["data"]
    assert data["status"] == "draft"
    assert data["version"] == 1
    assert {t["slug"] for t in data["tags"]} == {"vpn", "howto"}


async def test_draft_hidden_from_browse_but_visible_after_publish(client, content_admin):
    headers = await auth_headers(client, content_admin)
    created = (await _create_article(client, headers)).json()["data"]
    article_id = created["id"]

    # Browse (published-only) must not show the draft.
    browse = await client.get("/api/v1/knowledge", headers=headers)
    assert browse.status_code == 200
    assert all(item["id"] != article_id for item in browse.json()["data"]["items"])

    # Publish it.
    pub = await client.post(
        f"/api/v1/knowledge/{article_id}/publish", json={}, headers=headers
    )
    assert pub.status_code == 200
    published = pub.json()["data"]
    assert published["status"] == "published"
    assert published["published_at"] is not None

    # Now it appears in browse.
    browse2 = await client.get("/api/v1/knowledge", headers=headers)
    ids = [item["id"] for item in browse2.json()["data"]["items"]]
    assert article_id in ids


async def test_version_history_grows_with_lifecycle(client, content_admin):
    headers = await auth_headers(client, content_admin)
    created = (await _create_article(client, headers)).json()["data"]
    article_id = created["id"]

    await client.patch(
        f"/api/v1/knowledge/{article_id}",
        json={"title": "Reset your VPN password (updated)"},
        headers=headers,
    )
    await client.post(f"/api/v1/knowledge/{article_id}/publish", json={}, headers=headers)

    versions = await client.get(
        f"/api/v1/knowledge/{article_id}/versions", headers=headers
    )
    assert versions.status_code == 200
    history = versions.json()["data"]
    # create (v1) + update (v2) + publish (v3) → at least 3 snapshots, newest first.
    assert len(history) >= 3
    assert history[0]["version"] >= history[-1]["version"]


async def test_archive_and_soft_delete(client, content_admin):
    headers = await auth_headers(client, content_admin)
    created = (await _create_article(client, headers)).json()["data"]
    article_id = created["id"]

    arch = await client.post(
        f"/api/v1/knowledge/{article_id}/archive", json={}, headers=headers
    )
    assert arch.json()["data"]["status"] == "archived"

    deleted = await client.delete(f"/api/v1/knowledge/{article_id}", headers=headers)
    assert deleted.status_code == 200
    # Soft-deleted → detail now 404s (default reads exclude deleted).
    gone = await client.get(f"/api/v1/knowledge/{article_id}", headers=headers)
    assert gone.status_code == 404


async def test_pagination_search_and_filter(client, content_admin):
    headers = await auth_headers(client, content_admin)
    # Publish two distinct articles.
    a = (await _create_article(client, headers, title="Alpha networking guide")).json()["data"]
    b = (await _create_article(client, headers, title="Beta printer setup")).json()["data"]
    for art in (a, b):
        await client.post(f"/api/v1/knowledge/{art['id']}/publish", json={}, headers=headers)

    # Search narrows to the matching title.
    search = await client.get("/api/v1/knowledge?search=printer", headers=headers)
    items = search.json()["data"]["items"]
    assert any("printer" in i["title"].lower() for i in items)
    assert all("alpha" not in i["title"].lower() for i in items)

    # Pagination metadata is present and correct.
    page = await client.get("/api/v1/knowledge?page=1&page_size=1", headers=headers)
    body = page.json()["data"]
    assert body["page_size"] == 1
    assert len(body["items"]) == 1
    assert body["total"] >= 2


async def test_manage_all_shows_drafts(client, content_admin):
    headers = await auth_headers(client, content_admin)
    created = (await _create_article(client, headers)).json()["data"]
    resp = await client.get("/api/v1/knowledge/manage/all?status=draft", headers=headers)
    assert resp.status_code == 200
    ids = [i["id"] for i in resp.json()["data"]["items"]]
    assert created["id"] in ids
