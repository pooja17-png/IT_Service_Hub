"""User Management admin CRUD + taxonomy HTTP tests."""

from __future__ import annotations

from tests.conftest import auth_headers


async def test_user_list_requires_permission(client, seeded_user):
    headers = await auth_headers(client, seeded_user)
    resp = await client.get("/api/v1/users", headers=headers)
    assert resp.status_code == 403


async def test_admin_can_create_list_update_delete_user(client, content_admin):
    headers = await auth_headers(client, content_admin)

    created = await client.post(
        "/api/v1/users",
        json={
            "email": "newhire@example.com",
            "full_name": "New Hire",
            "password": "Str0ng!Passw0rd",
            "role_codes": [],
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text
    user_id = created.json()["data"]["id"]

    listing = await client.get("/api/v1/users?search=newhire", headers=headers)
    assert listing.status_code == 200
    assert any(u["id"] == user_id for u in listing.json()["data"]["items"])

    updated = await client.patch(
        f"/api/v1/users/{user_id}",
        json={"status": "suspended"},
        headers=headers,
    )
    assert updated.json()["data"]["status"] == "suspended"

    deleted = await client.delete(f"/api/v1/users/{user_id}", headers=headers)
    assert deleted.status_code == 200
    # Soft-deleted → subsequent read 404s.
    assert (await client.get(f"/api/v1/users/{user_id}", headers=headers)).status_code == 404


async def test_duplicate_email_is_conflict(client, content_admin):
    headers = await auth_headers(client, content_admin)
    body = {
        "email": "dupe@example.com",
        "full_name": "Dupe",
        "password": "Str0ng!Passw0rd",
        "role_codes": [],
    }
    first = await client.post("/api/v1/users", json=body, headers=headers)
    assert first.status_code == 201
    second = await client.post("/api/v1/users", json=body, headers=headers)
    assert second.status_code == 409


async def test_taxonomy_category_crud(client, content_admin, seeded_user):
    admin_headers = await auth_headers(client, content_admin)

    created = await client.post(
        "/api/v1/taxonomy/categories",
        json={"slug": "network-vpn", "name": "Network & VPN"},
        headers=admin_headers,
    )
    assert created.status_code == 201
    category_id = created.json()["data"]["id"]

    # Any authenticated user can read categories.
    user_headers = await auth_headers(client, seeded_user)
    listing = await client.get("/api/v1/taxonomy/categories", headers=user_headers)
    assert listing.status_code == 200
    assert any(c["slug"] == "network-vpn" for c in listing.json()["data"]["items"])

    # But not create them.
    forbidden = await client.post(
        "/api/v1/taxonomy/categories",
        json={"slug": "x", "name": "X"},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    deleted = await client.delete(
        f"/api/v1/taxonomy/categories/{category_id}", headers=admin_headers
    )
    assert deleted.status_code == 200
