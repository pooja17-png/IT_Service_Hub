"""
Tests for the enterprise observability & hardening surface:

* metrics registry (rendering + collection) and the ``/metrics`` endpoint,
* security headers on responses,
* input sanitization (control chars, oversized bodies) + the pure utilities,
* the error-monitoring reporter structure,
* request-id log enrichment,
* the admin audit-review API.
"""

from __future__ import annotations

import logging

import pytest

from app.core.observability.error_monitoring import (
    ErrorContext,
    LoggingErrorReporter,
    NullErrorReporter,
    report_exception,
    set_error_reporter,
)
from app.core.observability.metrics import (
    InMemoryMetricsCollector,
    render_json,
    render_prometheus,
)
from app.core.observability.sanitization import (
    contains_control_characters,
    sanitize_text,
)
from tests.conftest import auth_headers

# --- metrics registry (unit) ------------------------------------------------

def test_metrics_collector_records_requests_and_renders():
    c = InMemoryMetricsCollector()
    c.observe_request("GET", "/api/v1/users/{id}", 200, 12.5)
    c.observe_request("GET", "/api/v1/users/{id}", 500, 40.0)
    c.increment("rate_limited_requests_total")
    c.set_gauge("http_requests_in_flight", 3)

    snap = c.snapshot()
    assert snap.counters["http_requests_total"] == 2
    assert snap.counters["http_server_errors_total"] == 1
    assert snap.gauges["http_requests_in_flight"] == 3

    prom = render_prometheus(snap)
    assert "http_requests_total 2" in prom
    assert "http_request_duration_ms_bucket" in prom
    assert 'le="+Inf"' in prom

    js = render_json(snap)
    assert js["counters"]["http_requests_total"] == 2
    assert "GET /api/v1/users/{id}" in js["request_latency"]
    assert js["request_latency"]["GET /api/v1/users/{id}"]["count"] == 2


def test_metrics_collector_isolated_series():
    c = InMemoryMetricsCollector()
    c.increment("a")
    c.increment("b", 5)
    snap = c.snapshot()
    assert snap.counters["a"] == 1
    assert snap.counters["b"] == 5


# --- sanitization utilities (unit) ------------------------------------------

def test_sanitize_removes_control_chars_but_keeps_whitespace():
    dirty = "hello\x00world\x07\tline\nbreak"
    assert contains_control_characters(dirty) is True
    clean = sanitize_text(dirty)
    assert "\x00" not in clean and "\x07" not in clean
    assert "\t" in clean and "\n" in clean
    assert clean == "helloworld\tline\nbreak"


def test_sanitize_is_idempotent_and_noop_on_clean_text():
    clean = "Perfectly normal title 123"
    assert contains_control_characters(clean) is False
    assert sanitize_text(clean) is clean
    assert sanitize_text(sanitize_text(clean)) == clean


# --- error monitoring structure (unit) --------------------------------------

def test_logging_error_reporter_emits(caplog):
    reporter = LoggingErrorReporter()
    ctx = ErrorContext(
        request_id="req-1", method="GET", path="/boom", client_ip="1.2.3.4", user_agent="pytest"
    )
    with caplog.at_level(logging.ERROR, logger="app.errors"):
        reporter.capture(ValueError("kaboom"), ctx)
    assert any("ValueError" in r.message or "kaboom" in str(r.exc_info) for r in caplog.records)


def test_report_exception_never_raises_even_if_reporter_throws():
    class Exploding(NullErrorReporter):
        def capture(self, exc, context):  # noqa: ANN001, D102
            raise RuntimeError("reporter down")

    set_error_reporter(Exploding())
    try:
        # Must swallow the reporter failure and not propagate.
        report_exception(ValueError("original"), method="GET", path="/x")
    finally:
        set_error_reporter(None)  # reset to config-built default


# --- HTTP surface (integration) ---------------------------------------------

@pytest.mark.asyncio
async def test_security_headers_present(client):
    resp = await client.get("/api/v1/version")
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert resp.headers["X-Frame-Options"] == "DENY"
    assert "Content-Security-Policy" in resp.headers
    assert "Permissions-Policy" in resp.headers
    assert resp.headers["X-Request-ID"]


@pytest.mark.asyncio
async def test_metrics_endpoint_prometheus_and_json(client):
    # Generate some traffic first so counters are non-zero.
    await client.get("/api/v1/version")

    prom = await client.get("/api/v1/metrics")
    assert prom.status_code == 200
    assert "text/plain" in prom.headers["content-type"]
    assert "http_requests_total" in prom.text

    js = await client.get("/api/v1/metrics", params={"format": "json"})
    assert js.status_code == 200
    body = js.json()
    assert body["success"] is True
    assert "counters" in body["data"]


@pytest.mark.asyncio
async def test_input_sanitization_rejects_control_characters(client):
    # A raw JSON body with an embedded null byte is rejected before handler.
    resp = await client.post(
        "/api/v1/auth/login",
        content=b'{"email": "a@b.com\x00", "password": "x"}',
        headers={"content-type": "application/json"},
    )
    assert resp.status_code == 400
    assert resp.json()["error"]["code"] == "invalid_input"


@pytest.mark.asyncio
async def test_input_sanitization_allows_normal_login(client, seeded_user):
    # Sanitization must not break a legitimate JSON POST (body re-injection works).
    resp = await client.post("/api/v1/auth/login", json=seeded_user)
    assert resp.status_code == 200, resp.text


@pytest.mark.asyncio
async def test_oversized_body_rejected(client):
    resp = await client.post(
        "/api/v1/auth/login",
        content=b"x" * 16,
        headers={"content-type": "application/json", "content-length": str(10 * 1024 * 1024)},
    )
    assert resp.status_code == 413


# --- audit review API (integration) -----------------------------------------

@pytest.mark.asyncio
async def test_audit_list_requires_permission(client, seeded_user):
    # A standard user (no audit:read) is denied.
    headers = await auth_headers(client, seeded_user)
    resp = await client.get("/api/v1/audit", headers=headers)
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_audit_list_returns_entries_for_admin(client, audit_admin):
    # Logging in itself writes login.succeeded audit entries, so the trail is
    # non-empty by the time the admin reads it.
    headers = await auth_headers(client, audit_admin)
    resp = await client.get("/api/v1/audit", headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["total"] >= 1
    assert any(item["action"] == "login.succeeded" for item in data["items"])


@pytest.mark.asyncio
async def test_audit_list_filters_by_action(client, audit_admin):
    headers = await auth_headers(client, audit_admin)
    resp = await client.get(
        "/api/v1/audit", headers=headers, params={"action": "login.succeeded"}
    )
    assert resp.status_code == 200
    for item in resp.json()["data"]["items"]:
        assert item["action"] == "login.succeeded"
