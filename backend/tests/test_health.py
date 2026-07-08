"""Smoke tests for the health probes and version endpoint."""

from __future__ import annotations


async def test_root_liveness(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


async def test_v1_liveness(client):
    resp = await client.get("/api/v1/health/live")
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    assert body["data"]["status"] == "ok"


async def test_readiness_checks_database(client):
    resp = await client.get("/api/v1/health/ready")
    assert resp.status_code == 200
    body = resp.json()
    assert body["data"]["checks"]["database"] == "ok"


async def test_request_id_header_present(client):
    resp = await client.get("/health")
    assert "X-Request-ID" in resp.headers
