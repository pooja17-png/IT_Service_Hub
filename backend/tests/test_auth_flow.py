"""End-to-end tests for the authentication flow over the HTTP API."""

from __future__ import annotations


async def _login(client, creds):
    return await client.post("/api/v1/auth/login", json=creds)


async def test_login_success_returns_token_pair(client, seeded_user):
    resp = await _login(client, seeded_user)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["access_token"]
    assert data["refresh_token"]
    assert data["token_type"] == "bearer"
    assert data["expires_in"] > 0


async def test_login_wrong_password_is_401_with_envelope(client, seeded_user):
    resp = await _login(client, {"email": seeded_user["email"], "password": "nope"})
    assert resp.status_code == 401
    body = resp.json()
    assert body["success"] is False
    assert body["error"]["code"] == "invalid_credentials"


async def test_login_unknown_user_is_401(client, seeded_user):
    resp = await _login(client, {"email": "ghost@example.com", "password": "whatever"})
    assert resp.status_code == 401


async def test_me_requires_authentication(client, seeded_user):
    resp = await client.get("/api/v1/users/me")
    assert resp.status_code == 401


async def test_me_returns_profile_with_roles(client, seeded_user):
    login = await _login(client, seeded_user)
    access = login.json()["data"]["access_token"]
    resp = await client.get(
        "/api/v1/users/me", headers={"Authorization": f"Bearer {access}"}
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["email"] == seeded_user["email"]
    assert "user" in data["roles"]


async def test_refresh_rotates_token(client, seeded_user):
    login = await _login(client, seeded_user)
    old_refresh = login.json()["data"]["refresh_token"]

    resp = await client.post("/api/v1/auth/refresh", json={"refresh_token": old_refresh})
    assert resp.status_code == 200
    new_refresh = resp.json()["data"]["refresh_token"]
    assert new_refresh != old_refresh


async def test_refresh_reuse_detection_revokes(client, seeded_user):
    login = await _login(client, seeded_user)
    old_refresh = login.json()["data"]["refresh_token"]

    # First refresh rotates (old token now revoked).
    first = await client.post("/api/v1/auth/refresh", json={"refresh_token": old_refresh})
    assert first.status_code == 200
    new_refresh = first.json()["data"]["refresh_token"]

    # Reusing the OLD (revoked) token is rejected...
    reuse = await client.post("/api/v1/auth/refresh", json={"refresh_token": old_refresh})
    assert reuse.status_code == 401
    assert reuse.json()["error"]["code"] == "token_invalid"

    # ...and reuse-detection revoked the whole family, so the new one is dead too.
    after = await client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
    assert after.status_code == 401


async def test_logout_revokes_refresh_token(client, seeded_user):
    login = await _login(client, seeded_user)
    access = login.json()["data"]["access_token"]
    refresh = login.json()["data"]["refresh_token"]

    logout = await client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": refresh},
        headers={"Authorization": f"Bearer {access}"},
    )
    assert logout.status_code == 200

    # The revoked refresh token can no longer be used.
    resp = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
    assert resp.status_code == 401
